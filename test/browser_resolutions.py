"""Browser regression: seasonal cues, encrypted persistence and account reload lock."""
from pathlib import Path
import os
import socket
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
EMAIL = "winter@example.test"
PASSWORD = "a strong synthetic journal password"


def sign_in(page):
    page.locator("#email").fill(EMAIL)
    page.locator("#current-password").fill(PASSWORD)
    page.get_by_role("button", name="Sign in", exact=True).click()
    expect(page.get_by_role("heading", name="Hello, Winter.")).to_be_visible(timeout=12000)


def run():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory() as temp:
        env = {**os.environ, "PORT":str(port), "DATA_DIR":temp, "PUBLIC_ORIGIN":url, "STILL_ENV":"test"}
        with subprocess.Popen([sys.executable, "server.py"], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True) as proc:
            try:
                assert "listening" in proc.stdout.readline()
                with sync_playwright() as p:
                    launch = {"args":["--no-sandbox"]}
                    if binary := os.environ.get("CHROMIUM_EXECUTABLE"):
                        launch["executable_path"] = binary
                    browser = p.chromium.launch(**launch)
                    desktop = browser.new_context(viewport={"width":1280,"height":900})
                    mobile = browser.new_context(viewport={"width":390,"height":750}, is_mobile=True, has_touch=True, color_scheme="dark")
                    a, b = desktop.new_page(), mobile.new_page()
                    errors = []
                    for page in [a, b]:
                        page.on("pageerror", lambda e: errors.append(str(e)))
                        page.add_init_script("""{
                          const NativeDate = Date;
                          globalThis.Date = class extends NativeDate {
                            constructor(...args) { super(...(args.length ? args : [globalThis.stillDate || '2026-12-10T12:00:00'])); }
                          };
                          globalThis.Date.now = NativeDate.now;
                        }""")
                        page.goto(url)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    a.locator("#first-name").fill("Winter")
                    a.locator("#email").fill(EMAIL)
                    a.locator("#new-password").fill(PASSWORD)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    expect(a.locator(".resolution-note h2")).to_have_text("Resolutions for 2027")
                    a.get_by_role("button",name="Write a note",exact=True).click()
                    a.locator("#resolution-text").fill("Take a long walk\nLeave space for music")
                    with a.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        a.get_by_role("button",name="Save",exact=True).click()
                    sign_in(b)
                    expect(b.locator(".resolution-note")).to_have_count(0)  # December note exists; no 2026 reminder
                    b.get_by_role("button",name="Journal",exact=True).click()
                    b.locator("#archive-mode").select_option("resolutions")
                    expect(b.locator(".resolution-points li")).to_have_text(["Take a long walk","Leave space for music"])
                    b.locator("button[data-action='edit-resolution'][data-year='2027']").click()
                    expect(b.locator("#resolution-text")).to_have_value("Take a long walk\nLeave space for music")
                    assert b.evaluate("getComputedStyle(document.querySelector('dialog'), '::backdrop').backgroundColor") != "rgba(16, 33, 24, 0.55)"
                    b.keyboard.press("Escape")
                    b.evaluate("globalThis.stillDate='2027-01-04T12:00:00'")
                    b.get_by_role("button",name="Today",exact=True).click()
                    expect(b.locator(".resolution-note h2")).to_have_text("A note from your earlier self")
                    assert b.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    a.get_by_role("button",name="Settings",exact=True).click()
                    with a.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        a.locator("#lock-on-reload").check()
                    assert a.evaluate("sessionStorage.getItem('still-release2-unlock')") is None
                    # Device B had already been signed in before A changed the setting.
                    assert b.evaluate("sessionStorage.getItem('still-release2-unlock')") is not None
                    b.reload()
                    expect(b.locator("#current-password")).to_be_visible(timeout=12000)
                    assert b.locator(".layout,.resolution-note").count() == 0
                    a.reload()
                    expect(a.locator("#current-password")).to_be_visible(timeout=12000)
                    sign_in(b)
                    b.get_by_role("button",name="Settings",exact=True).click()
                    expect(b.locator("#lock-on-reload")).to_be_checked()
                    with b.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        b.locator("#lock-on-reload").uncheck()
                    b.reload()
                    expect(b.get_by_role("heading",name="Hello, Winter.")).to_be_visible(timeout=12000)
                    assert not errors, errors
                    print("PASS: desktop/mobile resolutions, synced content, January reminder and cross-device reload lock.")
            finally:
                proc.terminate()


if __name__ == "__main__":
    run()
