"""Bucket list lifecycle, period insights, cross-device sync and mobile layout."""
import os, socket, subprocess, sys, tempfile, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
EMAIL="bucket@example.test"
PASSWORD="synthetic bucket list password"
def run():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
    url=f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory() as temp:
        env={**os.environ,"PORT":str(port),"DATA_DIR":temp,"PUBLIC_ORIGIN":url,"STILL_ENV":"test"}
        with subprocess.Popen([sys.executable,"server.py"],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True) as proc:
            try:
                assert "listening" in proc.stdout.readline()
                with sync_playwright() as p:
                    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
                    desktop=browser.new_context(viewport={"width":1280,"height":900},locale="en-US")
                    mobile=browser.new_context(viewport={"width":320,"height":750},is_mobile=True,has_touch=True,color_scheme="dark",locale="en-US")
                    a,b=desktop.new_page(),mobile.new_page()
                    errors=[]
                    for page in [a,b]:
                        page.on("pageerror",lambda e: errors.append(str(e)))
                        page.add_init_script("""{
                          const NativeDate = Date;
                          globalThis.Date = class extends NativeDate {
                            constructor(...args) {super(...(args.length?args:['2026-12-23T12:00:00']));}
                          };
                          globalThis.Date.now=NativeDate.now;
                        }""")
                        page.goto(url)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    a.locator("#first-name").fill("Alex")
                    a.locator("#email").fill(EMAIL)
                    a.locator("#new-password").fill(PASSWORD)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    expect(a.locator(".nav [data-route=bucket]")).to_be_visible(timeout=20000)
                    a.locator(".nav [data-route=bucket]").click()
                    def add(title):
                        a.get_by_role("button",name="Add a wish",exact=True).first.click()
                        a.locator("#bucket-form [name=title]").fill(title)
                        a.get_by_role("button",name="Done",exact=True).click()
                        expect(a.locator(".bucket-title").filter(has_text=title)).to_be_visible()
                    add("See the northern lights")
                    add("Learn pottery")
                    a.get_by_role("checkbox",name="Mark See the northern lights as fulfilled").check()
                    expect(a.get_by_role("checkbox",name="Mark See the northern lights as unfinished")).to_be_checked()
                    a.get_by_role("button",name="Edit completion date").click()
                    a.locator("#bucket-form [name=completedOn]").fill("2026-12-05")
                    a.get_by_role("button",name="Done",exact=True).click()
                    expect(a.locator(".bucket-date")).to_contain_text("December 5")
                    a.get_by_role("checkbox",name="Mark Learn pottery as fulfilled").check()
                    a.locator(".bucket-row").filter(has_text="Learn pottery").get_by_role("button",name="Edit completion date").click()
                    a.locator("#bucket-form [name=completedOn]").fill("")
                    a.get_by_role("button",name="Done",exact=True).click()
                    expect(a.locator(".bucket-row").filter(has_text="Learn pottery").get_by_text("Add a date")).to_be_visible()
                    a.locator(".nav [data-route=plots]").click()
                    expect(a.locator(".bucket-milestones")).to_contain_text("See the northern lights")
                    expect(a.locator(".bucket-milestones")).not_to_contain_text("Learn pottery")
                    expect(a.locator(".bucket-milestones")).to_contain_text("1 fulfilled wish has no date")
                    expect(a.locator(".bucket-months [role=listitem]")).to_have_count(12)
                    a.locator(".bucket-moment-date").click()
                    expect(a.locator(".bucket-milestones")).to_contain_text("See the northern lights")
                    expect(a.get_by_role("button",name="Move to trash")).to_have_count(0)
                    a.locator(".nav [data-route=insights]").click()
                    expect(a.locator(".bucket-milestones")).to_contain_text("See the northern lights")
                    a.get_by_role("button",name="‹",exact=True).click()
                    expect(a.locator(".bucket-milestones")).not_to_contain_text("See the northern lights")
                    a.locator(".nav [data-route=settings]").click()
                    a.get_by_role("button",name="Sync now",exact=True).last.click()
                    expect(a.locator(".sidebar-sync .sync")).to_have_text("Synced privately",timeout=15000)
                    b.locator("#email").fill(EMAIL);b.locator("#current-password").fill(PASSWORD)
                    b.get_by_role("button",name="Sign in",exact=True).click()
                    b.locator(".nav [data-route=bucket]").tap(timeout=15000)
                    expect(b.locator(".bucket-title")).to_have_count(2)
                    assert b.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    for width in [320,390,430]:
                        b.set_viewport_size({"width":width,"height":750})
                        assert b.evaluate("document.documentElement.scrollWidth <= innerWidth")
                        assert b.locator(".nav button").count()==6
                    b.screenshot(path="/tmp/still-bucket-mobile.png",animations="disabled")
                    a.locator(".nav [data-route=bucket]").click()
                    a.screenshot(path="/tmp/still-bucket-desktop.png",animations="disabled")
                    b.get_by_role("checkbox",name="Mark Learn pottery as unfinished").uncheck()
                    expect(b.get_by_role("checkbox",name="Mark Learn pottery as fulfilled")).not_to_be_checked()
                    b.locator(".bucket-row").filter(has_text="Learn pottery").get_by_role("button",name="Edit",exact=True).click()
                    b.get_by_role("button",name="Remove",exact=True).click()
                    b.get_by_role("button",name="Remove",exact=True).click()
                    expect(b.locator(".bucket-title")).to_have_count(1)
                    b.reload()
                    b.locator(".nav [data-route=bucket]").tap(timeout=15000)
                    expect(b.locator(".bucket-title")).to_have_count(1)
                    assert not errors,errors
                    print("PASS: bucket list create, toggle, optional date, monthly/yearly insights, cross-device sync, deletion and reload")
                    browser.close()
            finally:proc.terminate()
if __name__=="__main__":run()
