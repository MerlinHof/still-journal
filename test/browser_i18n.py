"""Browser regression for automatic locale, saved preference and original values."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
def run():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    url=f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory() as d:
        env={**os.environ,"PORT":str(port),"DATA_DIR":d,"PUBLIC_ORIGIN":url,"STILL_ENV":"test"}
        with subprocess.Popen([sys.executable,"server.py"],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True) as proc:
            try:
                assert "listening" in proc.stdout.readline()
                with sync_playwright() as p:
                    launch={"args":["--no-sandbox"]}
                    if os.environ.get("CHROMIUM_EXECUTABLE"):launch["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
                    browser=p.chromium.launch(**launch)
                    context=browser.new_context(locale="de-DE")
                    page=context.new_page()
                    errors=[]
                    page.on("pageerror",lambda e: (errors.append(str(e)),print("browser error:",str(e),flush=True)))
                    page.goto(url)
                    page.get_by_role("heading",name="Schön, dass du wieder da bist.").wait_for(timeout=10000)
                    assert page.locator("html").get_attribute("lang")=="de"
                    page.get_by_role("button",name="Konto erstellen",exact=True).click()
                    page.locator("#first-name").fill("Today")
                    page.locator("#email").fill("language@example.test")
                    page.locator("input[name=password]").fill("synthetic private testing password")
                    page.get_by_role("button",name="Konto erstellen",exact=True).click()
                    page.get_by_role("heading",name="Hallo, Today.",exact=True).wait_for(timeout=10000)
                    page.get_by_role("button",name="Einstellungen",exact=True).click()
                    page.locator("#language").select_option("fr")
                    page.get_by_role("heading",name="Ton espace",exact=True).wait_for(timeout=10000)
                    assert page.locator("html").get_attribute("lang")=="fr"
                    page.get_by_role("button",name="Aujourd’hui",exact=True).click()
                    page.get_by_role("heading",name="Bonjour, Today.",exact=True).wait_for(timeout=10000)
                    page.get_by_role("button",name="Commencer le rituel du jour",exact=True).click()
                    page.get_by_role("heading",name="Comment te sens-tu aujourd’hui ?",exact=True).wait_for(timeout=10000)
                    page.locator(".ritual-stages button").nth(1).click()
                    original="Keep this personal text unchanged."
                    page.locator("[data-field=text]").fill(original)
                    page.wait_for_timeout(800)
                    page.get_by_role("button",name="‹ Retour à aujourd’hui",exact=True).click()
                    page.get_by_role("button",name="Réglages",exact=True).click()
                    page.locator("#language").select_option("en")
                    page.get_by_role("heading",name="Make it yours",exact=True).wait_for(timeout=10000)
                    page.reload()
                    page.get_by_role("heading",name="Hello, Today.",exact=True).wait_for(timeout=10000)
                    page.get_by_role("button",name="Continue your ritual",exact=True).click()
                    page.get_by_role("button",name="Write",exact=True).click()
                    assert page.locator("[data-field=text]").input_value()==original
                    assert not errors,errors
                    print("PASS: browser language default, DE/FR/EN overrides, reload, personal content unchanged.")
            finally:
                proc.terminate()
if __name__=="__main__":
    run()

