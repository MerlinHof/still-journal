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
                          const interval = window.setInterval;
                          window.setInterval = (callback, delay, ...args) => {
                            if (delay === 30000) window.runBackgroundTick = callback;
                            return interval(callback, delay, ...args);
                          };
                        }""")
                        page.goto(url)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    a.locator("#first-name").fill("Winter")
                    a.locator("#email").fill(EMAIL)
                    a.locator("#new-password").fill(PASSWORD)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    expect(a.locator(".resolution-note h2")).to_have_text("Resolutions for 2027")
                    expect(a.locator(".week .day")).to_have_count(7)
                    expect(a.locator(".week .day").last).to_have_attribute("data-date","2026-12-10")
                    expect(a.locator(".week .day").first).to_have_attribute("data-date","2026-12-04")
                    halo = a.locator(".today-illumination .dusk-halo")
                    assert halo.evaluate("(el) => getComputedStyle(el).animationName") == "dusk-breathe"
                    a.emulate_media(reduced_motion="reduce")
                    assert halo.evaluate("(el) => getComputedStyle(el).animationName") == "none"
                    a.emulate_media(reduced_motion="no-preference")
                    a.get_by_role("button",name="Add a goal",exact=True).click()
                    expect(a.locator("#life-search")).to_be_visible()
                    expect(a.locator("dialog[open]")).to_have_count(0)
                    a.locator("#goal-title-0").fill("Take a long walk")
                    expect(a.locator("#resolution-form textarea")).to_have_count(0)
                    expect(a.locator("#goal-title-1")).to_have_value("")
                    expect(a.get_by_role("button", name="Remove goal 2")).to_be_disabled()
                    expect(a.get_by_role("button", name="Remove goal 2")).to_be_visible()
                    with a.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        a.locator("#goal-title-1").fill("Leave space for music")
                        a.get_by_role("button",name="Today",exact=True).click()
                    expect(a.locator(".resolution-note h2")).to_have_text("Resolutions for 2027")
                    a.reload()
                    expect(a.locator(".resolution-note h2")).to_have_text("Resolutions for 2027")
                    a.get_by_role("button",name="Not now",exact=True).click()
                    expect(a.locator(".resolution-note")).to_have_count(0)
                    a.get_by_role("button",name="Journal",exact=True).click()
                    a.get_by_role("button",name="Today",exact=True).click()
                    expect(a.locator(".resolution-note")).to_have_count(0)
                    a.evaluate("globalThis.stillDate='2026-12-11T12:00:00'")
                    a.get_by_role("button",name="Journal",exact=True).click()
                    a.get_by_role("button",name="Today",exact=True).click()
                    expect(a.locator(".resolution-note h2")).to_have_text("Resolutions for 2027")
                    sign_in(b)
                    expect(b.locator(".week .day")).to_have_count(7)
                    expect(b.locator(".week .day").first).to_have_attribute("data-date","2026-12-04")
                    # A day-rollover refresh during a press must not discard the click target.
                    b.evaluate("""() => {
                      const tab = document.querySelector('.nav [data-route=archive]');
                      tab.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, isPrimary:true, pointerId:23}));
                      globalThis.stillDate = '2026-12-11T12:00:00';
                      window.runBackgroundTick();
                      if (!tab.isConnected) throw Error('Background refresh replaced the pressed control');
                      tab.dispatchEvent(new PointerEvent('pointercancel', {bubbles:true, isPrimary:true, pointerId:23}));
                      globalThis.stillDate = '2026-12-10T12:00:00';
                    }""")
                    for route in ['plots', 'insights', 'settings', 'today', 'archive']:
                        b.locator(f'.nav [data-route={route}]').tap()
                        expect(b.locator(f'.nav [data-route={route}]')).to_have_attribute('aria-current', 'page')
                    b.locator("#search").focus()
                    b.wait_for_timeout(400)
                    assert b.evaluate("""() => {
                      const before = document.querySelector('.sidebar').getBoundingClientRect().bottom;
                      const viewport = window.visualViewport;
                      Object.defineProperty(viewport, 'height', {configurable:true, value: document.documentElement.clientHeight - 260});
                      viewport.dispatchEvent(new Event('resize'));
                      const after = document.querySelector('.sidebar').getBoundingClientRect().bottom;
                      delete viewport.height;
                      viewport.dispatchEvent(new Event('resize'));
                      return Math.abs(before - after - 260) < 2;
                    }""")
                    for width in [320, 390, 430]:
                        b.set_viewport_size({"width":width,"height":750})
                        for name in ['Timeline', 'Calendar', 'Life chapters', 'Trash']:
                            b.locator(".archive-filters .select-ui-trigger").tap()
                            b.locator(".archive-filters .select-ui-menu button").filter(has_text=name).tap(timeout=5000)
                            search = b.locator("#search").bounding_box()
                            dropdown = b.locator(".archive-filters .select-ui-trigger").bounding_box()
                            lane = b.locator(".main").evaluate("""el => {
                                const r = el.getBoundingClientRect(), s = getComputedStyle(el);
                                return [r.left + parseFloat(s.paddingLeft), r.right - parseFloat(s.paddingRight)];
                            }""")
                            assert abs(search["x"] - lane[0]) < 2 and abs(dropdown["x"] + dropdown["width"] - lane[1]) < 2, (width,name)
                            assert abs(search["y"] - dropdown["y"]) <= 2, (width,name,search,dropdown)
                            assert search["width"] >= 120 and search["x"] + search["width"] <= dropdown["x"], (width,name)
                            assert b.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,name)
                    b.set_viewport_size({"width":390,"height":750})
                    b.locator(".nav [data-route=life]").tap()
                    b.locator(".life-tabs [data-mode=resolutions]").tap()
                    expect(b.locator(".resolution-goals li")).to_have_text(["Take a long walk","Leave space for music"])
                    b.locator("#life-search").fill("walk")
                    expect(b.locator(".resolution-goals li")).to_have_text(["Take a long walk","Leave space for music"])
                    b.locator("#life-search").fill("nonsense query")
                    expect(b.get_by_text("No matching resolutions.")).to_be_visible()
                    b.locator("#life-search").clear()
                    b.locator("button[data-action='edit-resolution'][data-year='2027']").click()
                    expect(b.locator("#goal-title-1")).to_have_value("Leave space for music")
                    expect(b.locator("#goal-title-2")).to_be_focused()
                    with b.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        b.get_by_role("button",name="Remove goal 1",exact=True).click()
                        b.get_by_role("button",name="Done",exact=True).click()
                    expect(b.locator(".resolution-goals li")).to_have_text(["Leave space for music"])
                    b.evaluate("globalThis.stillDate='2027-01-04T12:00:00'")
                    b.get_by_role("button",name="Today",exact=True).click()
                    expect(b.locator(".resolution-note h2")).to_have_text("A note from your earlier self")
                    assert b.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    for page in [a, b]:
                        birds = page.locator(".today-illumination .dusk-birds")
                        motion = birds.evaluate("""async el => {
                          const animation = el.getAnimations()[0];
                          await animation.ready;
                          animation.pause();
                          animation.currentTime = 0;
                          const start = el.getBoundingClientRect();
                          animation.currentTime = 5000;
                          return Math.abs(el.getBoundingClientRect().left - start.left);
                        }""")
                        assert motion > 25
                    b.get_by_role("button",name="Your year",exact=True).click()
                    expect(b.get_by_role("heading",name="Reflection",exact=True)).to_have_count(0)
                    a.get_by_role("button",name="Today",exact=True).click()
                    a.get_by_role("button",name="Just write",exact=True).click()
                    assert a.locator(".ritual").bounding_box()["width"] == 725
                    metrics = a.locator(".writing").evaluate("""el => {
                         const s=getComputedStyle(el), rule=parseFloat(s.lineHeight);
                         return {width:el.clientWidth, height:el.clientHeight,
                           bottom:parseFloat(s.paddingTop)+7*rule-4};
                    }""")
                    assert metrics["height"] - metrics["bottom"] >= 8
                    assert abs(a.locator(".ritual-stages").bounding_box()["width"] - metrics["width"]) <= 1
                    assert abs(a.locator(".progress").bounding_box()["width"] - metrics["width"]) <= 1
                    with a.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        a.locator(".writing").fill("A winter walk")
                        a.get_by_role("button",name="Today",exact=True).click()
                    expect(a.locator('.recent-panel .entry-card[data-date="2026-12-11"]')).to_have_count(0)
                    assert (a.request.get(url+"/favicon.svg")).ok
                    b.get_by_role("button",name="Journal",exact=True).click()
                    b.get_by_role("button",name="Choose a date").click()
                    expect(b.get_by_role("dialog")).to_be_visible()
                    assert b.get_by_role("dialog").bounding_box()["width"] <= 390
                    b.keyboard.press("Escape")
                    a.get_by_role("button",name="Settings",exact=True).click()
                    expect(a.get_by_text("Still 2.5.1", exact=True)).to_be_visible()
                    expect(a.get_by_role("link",name="Still on GitHub")).to_have_attribute("href","https://github.com/MerlinHof/still-journal")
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
                    assert b.locator(".sidebar").evaluate("el => getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().left >= 12 && parseFloat(getComputedStyle(el).borderRadius) > 0")
                    # A second device gets a synced answer before the tracker is deleted.
                    a.reload()
                    sign_in(a)
                    assert a.locator(".sidebar").evaluate("el => parseFloat(getComputedStyle(el).borderRadius) > 0 && el.getBoundingClientRect().left >= 12")
                    assert a.evaluate("""() => {
                      document.querySelector('[data-route=settings]').click();
                      document.querySelector('[data-route=today]').click();
                      const slide = () => document.querySelector('.today-cover').getAnimations().find(a => a.effect.getTiming().duration === 420);
                      const first = slide();
                      if (!first) return false;
                      // A same-tab render during the transition must not erase the slide.
                      document.querySelector('[data-route=today]').click();
                      return !!slide();
                    }""")
                    a.locator('[data-action=begin]').click()
                    expect(a.locator('.question h2')).to_be_visible()
                    with a.expect_response(lambda r:r.url.endswith("/api/records") and r.request.method=="PUT" and r.ok):
                        a.locator('.option').first.click()
                        a.locator('[data-action=leave-ritual]').click()
                    b.reload()
                    expect(b.get_by_role("heading",name="Hello, Winter.")).to_be_visible(timeout=12000)
                    a.get_by_role("button",name="Settings",exact=True).click()
                    toggle = a.locator('[data-tracker-toggle=mood]')
                    toggle.locator('xpath=ancestor::details').evaluate("(el) => el.open = true")
                    toggle.uncheck()
                    a.get_by_role("button",name="Your year",exact=True).click()
                    expect(a.get_by_role("heading",name="Mood",exact=True)).to_be_visible()
                    a.get_by_role("button",name="Settings",exact=True).click()
                    toggle.locator('xpath=ancestor::details').evaluate("(el) => el.open = true")
                    edit = a.locator('[data-action=edit-tracker][data-id=mood]')
                    edit.click()
                    expect(a.locator('[name=archived]')).to_have_count(0)
                    a.get_by_role("button",name="Delete tracker",exact=True).click()
                    expect(a.get_by_role("button",name="Cancel",exact=True)).to_be_focused()
                    a.get_by_role("button",name="Cancel",exact=True).click()
                    expect(toggle).to_have_count(1)
                    edit.click()
                    a.get_by_role("button",name="Delete tracker",exact=True).click()
                    a.get_by_role("button",name="Delete permanently",exact=True).click()
                    expect(toggle).to_have_count(0)
                    a.get_by_role("button",name="Sync now",exact=True).last.click()
                    expect(a.locator(".sidebar .sync")).to_have_text("Synced privately", timeout=15000)
                    b.reload()
                    expect(b.get_by_role("heading",name="Hello, Winter.")).to_be_visible(timeout=12000)
                    b.get_by_role("button",name="Your year",exact=True).click()
                    expect(b.get_by_role("heading",name="Mood",exact=True)).to_have_count(0)
                    b.get_by_role("button",name="Settings",exact=True).click()
                    expect(b.locator('[data-tracker-toggle=mood]')).to_have_count(0)
                    with b.expect_download() as downloaded:
                        b.get_by_role("button",name="Export JSON",exact=True).click()
                    snapshot = downloaded.value.path().read_text()
                    import json
                    journal = json.loads(snapshot)
                    entries = [r["data"] for k,r in journal["records"].items() if k.startswith("entry:")]
                    assert entries and all("mood" not in e.get("answers", {}) for e in entries)
                    assert not errors, errors
                    print("PASS: desktop/mobile resolutions, synced content, January reminder and cross-device reload lock.")
            finally:
                proc.terminate()


if __name__ == "__main__":
    run()
