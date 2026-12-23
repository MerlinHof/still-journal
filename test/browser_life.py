"""Life navigation, note types, autosave, sync and responsive layout."""
import re, os, socket, subprocess, sys, tempfile, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
EMAIL="life@example.test"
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
                            constructor(...args) {super(...(args.length?args:[globalThis.stillDate || '2026-12-23T12:00:00']));}
                          };
                          globalThis.Date.now=NativeDate.now;
                        }""")
                        page.goto(url)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    a.locator("#first-name").fill("Alex")
                    a.locator("#email").fill(EMAIL)
                    a.locator("#new-password").fill(PASSWORD)
                    a.get_by_role("button",name="Create account",exact=True).click()
                    expect(a.locator(".nav [data-route=life]")).to_be_visible(timeout=20000)
                    a.locator(".nav [data-route=life]").click()
                    expect(a.locator(".life-tabs [data-mode=bucket]")).to_have_attribute("aria-current","page")
                    expect(a.locator(".page-head h1")).to_have_text("Bucket list")
                    a.locator(".life-tabs [data-mode=notes]").click()
                    expect(a.locator(".page-head h1")).to_have_text("Notes")
                    def add(title, typ):
                        a.get_by_role("button",name="New note",exact=True).first.click()
                        a.locator("#new-note-form [name=title]").fill(title)
                        a.locator("#new-note-form .select-ui-trigger").click()
                        a.locator("#new-note-form .select-ui-menu button").filter(has_text=re.compile("^"+typ+"$")).click()
                        a.get_by_role("button",name="Create note",exact=True).click()
                        expect(a.locator("#note-title")).to_have_value(title)
                    add("Motivational quotes","Text note")
                    a.locator("#note-text").fill("Be gentle with yourself.")
                    a.get_by_role("button",name="Done",exact=True).click()
                    expect(a.locator(".note-card")).to_contain_text("Be gentle with yourself.")
                    add("Baby names","List")
                    a.get_by_role("button",name="Add an item").click()
                    a.locator("[data-note-item]").first.fill("Lou")
                    a.get_by_role("button",name="Add an item").click()
                    a.locator("[data-note-item]").last.fill("Mila")
                    a.get_by_role("button",name="Done",exact=True).click()
                    add("Travel destinations","Checklist")
                    a.get_by_role("button",name="Add an item").click()
                    a.locator("[data-note-item]").first.fill("Iceland")
                    a.locator("[data-note-check]").first.check()
                    a.get_by_role("button",name="Add an item").click()
                    a.locator("[data-note-item]").last.fill("Japan")
                    # Switching directly to another Life view must persist without Done.
                    a.locator(".life-tabs [data-mode=letters]").click()
                    expect(a.get_by_role("button",name="Write a letter")).to_be_visible()
                    a.get_by_role("button",name="Write a letter").click()
                    a.locator("#record-form [name=title]").fill("A future letter")
                    a.locator("#record-form [name=open]").fill("2027-01-03")
                    a.locator("#record-form [name=text]").fill("Private future writing.")
                    a.locator("#record-form [type=submit]").click()
                    expect(a.get_by_text("A future letter")).to_be_visible()
                    a.locator(".life-tabs [data-mode=resolutions]").click()
                    a.locator("[data-action=edit-resolution]").first.click()
                    a.locator("#goal-title-0").fill("Make time for music")
                    a.get_by_role("button",name="Done",exact=True).click()
                    a.locator(".life-tabs [data-mode=bucket]").click()
                    a.get_by_role("button",name="Add a wish",exact=True).first.click()
                    a.locator("#bucket-form [name=title]").fill("See aurora")
                    a.get_by_role("button",name="Done",exact=True).click()
                    a.locator(".nav [data-route=archive]").click()
                    assert a.locator("#archive-mode option").all_text_contents()==["Timeline","Calendar","Life chapters","Trash"]
                    a.locator(".nav [data-route=settings]").click()
                    a.get_by_role("button",name="Sync now",exact=True).last.click()
                    expect(a.locator(".sidebar-sync .sync")).to_have_text("Synced privately",timeout=20000)
                    b.locator("#email").fill(EMAIL);b.locator("#current-password").fill(PASSWORD)
                    b.get_by_role("button",name="Sign in",exact=True).click()
                    b.locator(".nav [data-route=life]").tap(timeout=15000)
                    expect(b.locator(".bucket-title")).to_have_text("See aurora")
                    b.locator(".life-tabs [data-mode=letters]").tap()
                    expect(b.get_by_text("A future letter")).to_be_visible()
                    b.locator(".life-tabs [data-mode=resolutions]").tap()
                    expect(b.locator(".resolution-goals li")).to_have_text("Make time for music")
                    b.locator(".life-tabs [data-mode=notes]").tap()
                    expect(b.locator(".note-card")).to_have_count(3)
                    for width in [320,390,430]:
                        b.set_viewport_size({"width":width,"height":750})
                        assert b.evaluate("document.documentElement.scrollWidth <= innerWidth")
                        assert b.locator(".nav button").count()==6
                    b.screenshot(path="/tmp/still-life-mobile.png",animations="disabled")
                    a.locator(".nav [data-route=life]").click()
                    a.locator(".life-tabs [data-mode=notes]").click()
                    a.screenshot(path="/tmp/still-life-desktop.png",animations="disabled")
                    b.locator("#life-search").fill("Iceland")
                    expect(b.locator(".note-card")).to_have_count(1)
                    b.locator(".note-card").tap()
                    expect(b.locator("[data-note-check]").first).to_be_checked()
                    expect(b.locator("[data-note-item]").last).to_have_value("Japan")
                    b.locator("[data-note-item]").last.fill("Kyoto")
                    b.wait_for_timeout(500)
                    b.reload()
                    b.locator(".nav [data-route=life]").tap(timeout=15000)
                    b.locator(".life-tabs [data-mode=notes]").tap()
                    b.locator(".note-card").filter(has_text="Travel destinations").tap()
                    expect(b.locator("[data-note-item]").last).to_have_value("Kyoto")
                    b.get_by_role("button",name="Remove",exact=True).click()
                    b.get_by_role("dialog").get_by_role("button",name="Remove",exact=True).click()
                    expect(b.locator(".note-card")).to_have_count(2)
                    b.evaluate("globalThis.stillDate='2027-01-03T12:00:00'")
                    b.locator(".nav [data-route=today]").tap()
                    expect(b.locator(".resolution-note h2")).to_have_text("A letter is ready for you")
                    b.screenshot(path="/tmp/still-today-letter-mobile.png",animations="disabled")
                    b.evaluate("globalThis.stillDate='2027-01-03T12:00:00'")
                    b.locator(".nav [data-route=today]").tap()
                    expect(b.locator(".resolution-note h2")).to_have_text("A letter is ready for you")
                    expect(b.locator(".resolution-note")).not_to_contain_text("Private future writing.")
                    b.locator(".resolution-note [data-action=read-letter]").tap()
                    expect(b.locator(".page-head h1")).to_have_text("Future letters")
                    expect(b.locator(".letter-card")).to_contain_text("Private future writing.")
                    expect(b.locator(".letter-card")).to_contain_text("Opened letter")
                    b.locator(".nav [data-route=today]").tap()
                    expect(b.get_by_text("A letter is ready for you")).to_have_count(0)
                    assert not errors,errors
                    print("PASS: Life routes, notes of all kinds, search, auto-save, sync, reload, delete and mobile layout")
                    browser.close()
            finally:proc.terminate()
if __name__=="__main__":run()
