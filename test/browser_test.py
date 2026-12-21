"""Real UI regression test and reproducible README screenshots from synthetic data.

Run after installing playwright and a Chromium browser:
    python -m pip install playwright -r requirements-dev.txt
    python -m playwright install chromium
    python test/browser_test.py --screenshots
Set CHROMIUM_EXECUTABLE to use an existing compatible Chromium binary.
"""
import argparse
import datetime as dt
import json
import os
import random
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
ROOT=Path(__file__).resolve().parents[1]
# Use the independently implemented protocol from our API test for fixture generation.
from test_server import client_keys,seal
BASE="http://127.0.0.1:"+os.environ.get("TEST_PORT","18282")
EMAIL="demo@example.test"
PASSWORD="a very strong synthetic password"
def seed():
    keys=client_keys(EMAIL,PASSWORD)
    def post(path,method,payload,cookie=None):
        headers={"Content-Type":"application/json","Origin":BASE}
        if cookie:headers["Cookie"]=cookie
        req=urllib.request.Request(BASE+"/api/"+path,data=json.dumps(payload).encode(),headers=headers,method=method)
        with urllib.request.urlopen(req) as r:return r.headers,json.loads(r.read())
    headers,_=post("register","POST",{"email":EMAIL,"auth":keys["server-auth"].hex()})
    cookie=headers["Set-Cookie"].split(";")[0]
    random.seed(193)
    today=dt.date.today()
    options={"mood":["Terrible","Bad","Neutral","Good","Wonderful"],"cry":["No","No","No","A little","A lot"],"home":["Entirely home","Mostly home","Mostly out","Entirely out"],"shower":["Yes","Yes","Yes","No"],"food":["Mostly snacks","Convenience food","Mixed","Balanced","Fresh and varied"],"orgasm":["No","No","Once","Multiple times"],"energy":["Exhausted","Low","Normal","High"],"freedom":["None","A little","Most","All"],"sleep":["Terribly","Poorly","Okay","Well","Wonderfully"],"nature":["No","A little","A lot"]}
    memories=["A walk by the river","The first coffee of the morning","Dinner with friends","A quiet evening at home","The light through the trees","A rainy afternoon with a book"]
    texts=["The air was cold, but the forest felt peaceful. I took the long way home and noticed the trees in the evening light.","We cooked together and sat at the kitchen table for a long time. It felt good to simply be there.","I stayed home and read a few pages. The quiet was exactly what I needed today.","A busy day, but I found a small moment of peace in the garden. I want to remember the light."]
    start=today.replace(month=1,day=1)
    for i in range((today-start).days):
        day=start+dt.timedelta(days=i)
        if random.random()<.30 and day<today-dt.timedelta(days=7):continue
        answers={k:random.choice(v) for k,v in options.items()}
        if answers["cry"]!="No":answers["cry-reason"]=random.choice(["Sadness","Relief","Happiness"])
        record={"answers":answers,"notes":{},"reflection":random.choice(texts),"text":random.choice(texts),"memory":random.choice(memories),"intention":"Make a little space for tomorrow.","attachments":[],"completed":True,"cursor":0,"updatedAt":0}
        post("records","PUT",seal(EMAIL,keys,"entry:"+day.isoformat(),record,0),cookie)
def run(screenshots):
    errors=[]
    with tempfile.TemporaryDirectory() as d:
        # test_server imports server with a test-only DATA_DIR; use an isolated actual HTTP process.
        env={**os.environ,"DATA_DIR":d,"PORT":BASE.rsplit(":",1)[1],"PUBLIC_ORIGIN":BASE,"STILL_ENV":"test"}
        proc=subprocess.Popen([sys.executable,"server.py"],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
        try:
            assert "listening" in proc.stdout.readline()
            if screenshots:seed()
            with sync_playwright() as p:
                launch={"args":["--no-sandbox"]}
                if os.environ.get("CHROMIUM_EXECUTABLE"):launch["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
                browser=p.chromium.launch(**launch)
                context=browser.new_context(viewport={"width":1440,"height":1000},color_scheme="light",locale="en-US")
                page=context.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
                page.goto(BASE)
                shots=ROOT/"docs/screenshots";shots.mkdir(parents=True,exist_ok=True)
                def shot(name):
                    if screenshots:
                        page.locator("#toast").wait_for(state="hidden",timeout=6000)
                        page.screenshot(path=str(shots/(name+".jpg")),type="jpeg",quality=88,animations="disabled")
                page.get_by_role("heading",name="Welcome back.").wait_for();shot("login")
                def sky(layer):
                    return page.locator(f"{layer} #sky stop").first.evaluate("el=>getComputedStyle(el).stopColor")
                assert sky(".auth-illumination") == "rgb(145, 170, 149)"
                if not screenshots:
                    page.get_by_role("button",name="Create account",exact=True).click()
                    page.locator("#first-name").fill("Alex")
                page.locator("#email").fill(EMAIL);page.locator("input[name=password]").fill(PASSWORD)
                page.get_by_role("button",name="Show password").click()
                assert page.locator("input[name=password]").get_attribute("type")=="text"
                page.get_by_role("button",name="Hide password").click()
                assert page.locator("input[name=password]").get_attribute("type")=="password"
                page.get_by_role("button",name="Sign in" if screenshots else "Create account",exact=True).click()
                page.get_by_role("heading",name="Today" if screenshots else "Hello, Alex.",exact=True).wait_for(timeout=60000)
                page.get_by_role("button",name="Settings",exact=True).click()
                page.locator("#display-name").fill("Alex")
                page.get_by_role("button",name="Today",exact=True).click()
                page.wait_for_timeout(800);shot("today")
                assert sky(".today-illumination") == "rgb(145, 170, 149)"
                def stable_cover(p,completed):
                    cover=p.locator(".today-cover")
                    assert cover.get_attribute("data-completed")==str(completed).lower()
                    assert p.get_by_role("button",name="Choose a date").count()==0
                    if p.viewport_size["width"]<500:return
                    target=cover.locator(".primary")
                    for width in [1440,1000,760]:
                        p.set_viewport_size({"width":width,"height":920})
                        for zoom in ["100%","125%"]:
                            p.locator("body").evaluate("(e,z)=>e.style.zoom=z",zoom)
                            target.scroll_into_view_if_needed()
                            p.mouse.move(1,1)
                            size=lambda:cover.evaluate("e=>[e.offsetWidth,e.offsetHeight]")
                            geometry=size()
                            for _ in range(3):
                                target.hover()
                                p.wait_for_timeout(175)
                                assert size()==geometry,(completed,width,zoom,geometry,size())
                                p.mouse.move(1,1)
                    p.locator("body").evaluate("e=>e.style.removeProperty('zoom')")
                    p.set_viewport_size({"width":1440,"height":1000})
                    p.evaluate("window.scrollTo(0,0)")
                # Enter from outside at the arrow edge, then hold the pointer still.
                # The primary action may change color, not paint layer or hit target.
                action=page.locator('.today-actions .primary')
                page.mouse.move(1,1)
                action.scroll_into_view_if_needed()
                rect=action.bounding_box()
                paint=lambda: action.evaluate("""e=>{
                    const s=getComputedStyle(e), arrow=e.querySelector('svg');
                    return [s.backgroundColor,s.backgroundImage,s.boxShadow,getComputedStyle(arrow).translate];
                }""")
                rest=paint()
                x,y=rect['x']+rect['width']-8,rect['y']+rect['height']/2
                page.mouse.move(x,y)
                for _ in range(10):
                    colors=paint()
                    assert colors[1:]==rest[1:] and colors[1]=='none',colors
                    assert action.bounding_box()==rect
                    assert action.evaluate('(e,[x,y])=>e.contains(document.elementFromPoint(x,y))',[x,y])
                    page.wait_for_timeout(24)
                assert paint()[0]!=rest[0]
                stable_cover(page,False)
                assert page.locator(".topline").count()==0
                page.get_by_role("button",name="Begin today’s ritual").click()
                assert page.locator("[aria-current=step]").inner_text()=="Check-in"
                stages=page.locator(".ritual-stages")
                widths=stages.locator("button").evaluate_all("bs=>bs.map(b=>b.offsetWidth)")
                assert len(widths)==3 and max(widths)-min(widths)<=1 and sum(widths)>stages.evaluate("el=>el.clientWidth")*.94
                page.get_by_role("heading",name="How did you feel today?").wait_for();shot("ritual")
                page.get_by_role("button",name="Good",exact=True).click()
                assert page.get_by_role("heading",name="What emotion stayed with you the longest today?").count() or page.get_by_role("button",name="Joy",exact=True).is_visible()
                assert page.locator(".ritual .question h2").evaluate("el=>el===document.activeElement")
                page.get_by_role("button",name="Joy",exact=True).click()
                page.get_by_role("button",name="Hope",exact=True).click()
                assert page.get_by_role("button",name="Joy",exact=True).get_attribute("aria-pressed")=="true"
                page.get_by_role("button",name="Continue",exact=True).click()
                page.get_by_role("button",name="A little",exact=True).click()
                page.get_by_role("heading",name="What was behind the tears?").wait_for()
                page.get_by_role("button",name="Relief",exact=True).click()
                page.get_by_role("button",name="Write",exact=True).click();assert page.locator("[aria-current=step]").inner_text()=="Write";page.locator("[data-field=text]").fill("I walked beside the water today. The trees were still and the light was soft.\n\nI want to make more room for moments like this, without rushing through them.")
                badge=page.locator(".sidebar-sync .sync")
                expect(badge).to_have_text("Synced privately", timeout=6000)
                writer=page.locator("[data-field=text]")
                # Record sidebar changes while typing into the actual journal field.
                badge.evaluate("""el=>{
                    window.syncLabels=[];
                    new MutationObserver(()=>window.syncLabels.push(el.textContent))
                        .observe(el,{childList:true});
                }""")
                writer.press("End")
                writer.press_sequentially(" And another line.",delay=60)
                assert writer.input_value().endswith("And another line.")
                expect(badge).to_have_text("Synced privately",timeout=6000)
                labels=page.evaluate("window.syncLabels")
                assert "Saving on device…" not in labels and len(labels)<=2,labels
                shot("writing")
                page.get_by_role("button",name="Close",exact=True).click();page.locator("[data-field=memory]").fill("A walk beside the water")
                page.locator("[data-field=grateful]").fill("Morning light");page.locator("[data-field=intention]").fill("Take a slow morning.");page.get_by_role("button",name="Close the day").click()
                page.wait_for_timeout(700)
                stable_cover(page,True)
                page.get_by_role("button",name="Your year",exact=True).click();page.get_by_role("heading",name="Your year",exact=True).wait_for();shot("year")
                def aligned():
                    controls=page.locator(".year-tools .select-ui-trigger,.year-secondary .button")
                    assert controls.count()==4
                    heights=[o.bounding_box()["height"] for o in controls.all()]
                    assert max(heights)-min(heights)<2,heights
                    assert page.locator(".year-secondary").bounding_box()["y"]+1>=page.locator(".year-primary").bounding_box()["y"]
                aligned()
                def check_grid(p):
                    grid=p.locator("[data-carpet-grid]").first
                    geometry=grid.evaluate("""el=>{
                        const cells=[...el.querySelectorAll('.cell')].map(c=>c.getBoundingClientRect());
                        return [cells.length, cells[0].width, cells[0].height,
                                cells[30].top-cells[0].top, cells[31].left-cells[0].left,
                                cells[31].top-cells[0].top, el.scrollWidth-el.clientWidth];
                    }""")
                    count,w,h,dy,dx,row,overflow=geometry
                    assert count==372 and w>4 and abs(w-h)<1 and abs(dx)<1 and abs(dy)<1 and row>=h and overflow<=1,geometry
                check_grid(page)
                assert page.locator("#plot-group").input_value()=="highlights"
                page.locator('[data-action=move-plot][data-direction=down]:enabled').first.click()
                page.locator("#plot-group").select_option("all")
                page.locator("#plot-sort").select_option("most")
                page.get_by_role("heading",name="Gratitude",exact=True).last.wait_for()
                page.get_by_role("button",name="Expand Mood").click();page.locator("dialog").wait_for();page.get_by_role("button",name="Close dialog").click()
                page.get_by_role("button",name="Journal",exact=True).click();page.get_by_role("heading",name="Your journal").wait_for();shot("journal")
                assert page.locator(".archive-filters").evaluate("""el=>{
                    const r=el.getBoundingClientRect(), main=el.closest('.main');
                    const m=main.getBoundingClientRect(), st=getComputedStyle(main);
                    return Math.abs(r.right - (m.right - parseFloat(st.paddingRight))) < 2;
                }""")
                page.get_by_text("A walk beside the water",exact=True).click();page.get_by_role("heading",name="Observations").wait_for()
                page.get_by_role("button",name="Insights",exact=True).click();page.get_by_role("heading",name="Reflections").wait_for();shot("insights")
                page.get_by_role("button",name="Reflect on the month").click()
                page.locator("[name=mattered]").fill("Time outdoors and good conversations.")
                page.get_by_role("button",name="Save reflection").click()
                page.get_by_role("button",name="Settings",exact=True).click()
                page.locator("#language").select_option("de")
                assert page.locator("html").get_attribute("lang")=="de"
                page.locator("#language").select_option("fr")
                assert page.locator("html").get_attribute("lang")=="fr"
                page.locator("#language").select_option("en")
                page.get_by_role("heading",name="About Still").wait_for()
                page.get_by_role("button",name="New tracker").click()
                page.locator("#tracker-name").fill("Coffee");page.locator("#tracker-question").fill("Did you drink coffee?")
                page.get_by_role("button",name="Save tracker").click()
                page.locator(".tracker-group").filter(has=page.get_by_text("Coffee",exact=True)).locator("summary").click()
                page.get_by_text("Coffee",exact=True).wait_for()
                with page.expect_download() as ev:
                    page.get_by_role("button",name="Encrypted backup").click()
                backup=json.loads(Path(ev.value.path()).read_text())
                assert backup["format"]=="still-encrypted-backup-v1"
                assert "A walk beside the water" not in json.dumps(backup)
                with page.expect_download() as ev:
                    page.get_by_role("button",name="Add daily calendar reminder").click()
                assert "RRULE:FREQ=DAILY" in Path(ev.value.path()).read_text()
                page.wait_for_timeout(1200)
                page.locator("#theme").select_option("dark")
                page.get_by_role("button",name="Your year",exact=True).click()
                aligned();shot("year-dark")
                page.get_by_role("button",name="Today",exact=True).click();shot("dark")
                assert sky(".today-illumination") == "rgb(71, 70, 114)"
                assert page.locator("body").evaluate("el=>getComputedStyle(el).backgroundColor") == "rgb(24, 22, 34)"
                page.locator(".sidebar-sync").first.click();page.wait_for_timeout(1000)
                page.reload();page.get_by_role("heading",name="Hello, Alex.",exact=True).wait_for()
                # Offline edits, then another browser context reads decrypted synced data.
                context.set_offline(True)
                expect(page.locator(".sidebar-sync .sync")).to_have_text("Saved on device · offline")
                page.get_by_role("button",name="Revisit today’s journal").click();page.get_by_role("button",name="Edit this day").click()
                page.get_by_role("button",name="Wonderful",exact=True).click()
                page.wait_for_timeout(700)
                context.set_offline(False);page.wait_for_timeout(1800)
                mobile=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,color_scheme="light",locale="en-US")
                mp=mobile.new_page();mp.on("pageerror",lambda e:errors.append(str(e)));mp.goto(BASE);mp.locator("#email").fill(EMAIL);mp.locator("input[name=password]").fill(PASSWORD)
                mp.get_by_role("button",name="Sign in",exact=True).click()
                mp.get_by_role("heading",name="Hello, Alex.",exact=True).wait_for(timeout=60000)
                mp.get_by_text("Mood · Wonderful",exact=True).wait_for(timeout=10000)
                assert mp.locator(".nav button").count()==5
                for extra in [".sidebar-date",".sidebar .brand-block",".sidebar-bottom"]:
                    assert not mp.locator(extra).is_visible()
                bar=mp.locator(".sidebar").bounding_box()
                assert 44 <= bar["height"] <= 64 and 8 <= 844-bar["y"]-bar["height"] <= 36 and bar["x"] >= 12,bar
                assert mp.locator("meta[name=viewport]").get_attribute("content").find("user-scalable=no")>=0
                mp.get_by_role("button",name="Settings",exact=True).click()
                groups=mp.locator(".tracker-group")
                assert groups.count()>2 and mp.locator(".tracker-group[open]").count()==0
                groups.first.locator("summary").click()
                assert mp.locator(".tracker-group[open]").count()==1
                mp.locator("#theme").select_option("light")
                assert mp.locator(".tracker-group[open]").count()==1
                mp.get_by_role("button",name="Today",exact=True).click()
                mp.get_by_role("button",name="Settings",exact=True).click()
                assert mp.locator(".tracker-group[open]").count()==0
                mp.get_by_role("button",name="New tracker",exact=True).click()
                fs=mp.locator("#tracker-name").evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")
                assert fs>=16,fs
                mp.get_by_role("button",name="Close dialog").click()
                mp.get_by_role("button",name="Today",exact=True).click()
                assert mp.evaluate("document.documentElement.scrollWidth <= innerWidth")
                mp.get_by_role("button",name="Your year",exact=True).click()
                check_grid(mp)
                assert mp.evaluate("document.documentElement.scrollWidth <= innerWidth")
                mp.get_by_role("button",name="Today",exact=True).click()
                if screenshots:
                    mp.wait_for_timeout(1000)
                    mp.screenshot(path=str(shots/"mobile.jpg"),type="jpeg",quality=90,animations="disabled")
                assert not errors,errors
                print("PASS: real browser registration/login, conditional questions, writing, archive, plots, monthly review, customization, theme, offline edit and cross-device decryption.")
                browser.close()
        finally:proc.terminate();proc.wait()
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--screenshots",action="store_true");run(parser.parse_args().screenshots)
