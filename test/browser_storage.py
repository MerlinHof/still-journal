"""Run actual browser storage against the Python backend with synthetic data."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
async () => {
  const { Vault } = await import('/store.js');
  const same = (x,y) => {if(JSON.stringify(x)!==JSON.stringify(y))throw Error(JSON.stringify({x,y}))};
  const v = window.stillTest = new Vault(()=>{},()=>{});
  await v.open('runbook@example.test','long synthetic test password','register');
  const id='entry:2026-03-15';
  await v.set(id,{text:'prior observation'});
  await v.sync();
  const first=v.set(id,{text:'discarded transient input'});
  const second=v.set(id,{text:'latest observation'});
  await Promise.all([first,second]);
  await v.sync();
  await v.remember();
  const history=await v.listVersions(id);
  same(history.versions.map(x=>x.revision),[1]);
  same(await v.readVersion(id,1),{text:'prior observation'});
  await v.restoreVersion(id,1);
  await v.sync();
  same(v.get(id),{text:'prior observation'});
  same(await v.readVersion(id,2),{text:'latest observation'});
}
"""

def run():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=sock.getsockname()[1]
    url=f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory() as temp:
        env={**os.environ,"PORT":str(port),"DATA_DIR":temp,"PUBLIC_ORIGIN":url,"STILL_ENV":"test"}
        with subprocess.Popen([sys.executable,"server.py"],cwd=ROOT,env=env,
                              stdout=subprocess.PIPE,text=True) as proc:
            try:
                assert "listening" in proc.stdout.readline()
                assert len(list((Path(temp)/"backups").glob("*.sqlite")))==1
                with sync_playwright() as p:
                    launch={"args":["--no-sandbox"]}
                    if os.environ.get("CHROMIUM_EXECUTABLE"):
                        launch["executable_path"]=os.environ["CHROMIUM_EXECUTABLE"]
                    browser=p.chromium.launch(**launch)
                    context=browser.new_context()
                    # Static manifest provides a same-origin environment without
                    # the real UI auto-unlocking a second Vault for these tests.
                    page=context.new_page()
                    page.goto(url+"/manifest.webmanifest")
                    page.evaluate(SCRIPT)
                    page.reload()
                    page.evaluate("""async () => {
                      const { Vault } = await import('/store.js');
                      const v = window.stillTest = new Vault(()=>{},()=>{});
                      if(!await v.resume())throw Error('Reload lost the active journal');
                      if(v.get('entry:2026-03-15').text!=='prior observation')throw Error('Reload lost journal entry');
                    }""")
                    duplicate=context.new_page()
                    duplicate.goto(url+"/manifest.webmanifest")
                    failure=duplicate.evaluate("""async () => {
                        const { Vault } = await import('/store.js');
                        try {await new Vault(()=>{},()=>{}).open('runbook@example.test','long synthetic test password','login')}
                        catch (e) {return e.message}
                    }""")
                    assert "in another tab" in failure, failure
                    page.evaluate("window.stillTest.close()")
                    context.set_offline(True)
                    duplicate.evaluate("""async () => {
                      const { Vault } = await import('/store.js');
                      const v = new Vault(()=>{},()=>{});
                      await v.open('runbook@example.test','long synthetic test password','login');
                      if(v.get('entry:2026-03-15').text!=='prior observation')throw Error('Missing local copy');
                      await v.set('entry:2026-03-15',{text:'offline observation'});
                      await v.lock();
                    }""")
                    context.set_offline(False)
                    duplicate.evaluate("""async () => {
                      const { Vault } = await import('/store.js');
                      const v = new Vault(()=>{},()=>{});
                      await v.open('runbook@example.test','long synthetic test password','login');
                      if(v.get('entry:2026-03-15').text!=='offline observation')throw Error('Missing offline edit');
                      if(Object.keys(v.pending).length)throw Error('Offline edit failed to sync');
                      await v.lock();
                    }""")
                    # A second device uploads a competing edit while the first
                    # has an offline draft. Choosing remote still saves the draft.
                    main=context.new_page()
                    main.goto(url+"/manifest.webmanifest")
                    other=browser.new_context().new_page()
                    other.goto(url+"/manifest.webmanifest")
                    for tab in (main,other):
                        tab.evaluate("""async () => {
                          const { Vault } = await import('/store.js');
                          const v = window.stillTest = new Vault(()=>{},()=>{});
                          await v.open('runbook@example.test','long synthetic test password','login');
                        }""")
                    context.set_offline(True)
                    main.evaluate("window.stillTest.set('entry:2026-03-15',{text:'unsynced branch'})")
                    other.evaluate("""async () => {
                      await window.stillTest.set('entry:2026-03-15',{text:'other device'});
                      await window.stillTest.sync();
                    }""")
                    context.set_offline(False)
                    main.evaluate("""async () => {
                      const v=window.stillTest,id='entry:2026-03-15';
                      await v.sync();
                      if(!v.conflicts[id])throw Error('Missing conflict');
                      v.resolve(id,'remote');
                      await v.sync();
                      if(v.get(id).text!=='other device')throw Error('Remote version not restored');
                      if(v.recoveredDrafts()[0]?.record?.text!=='unsynced branch')throw Error('Local branch lost');
                    }""")
                    other.evaluate("""async () => {
                      const v=window.stillTest;
                      await v.sync();
                      const branch=v.recoveredDrafts()[0];
                      if(branch?.record?.text!=='unsynced branch')throw Error('Local branch not synced');
                      await v.restoreDraft(branch.id);
                      await v.sync();
                      if(v.get(branch.recordId).text!=='unsynced branch')throw Error('Recovery branch not restored');
                    }""")
                    browser.close()
            finally:
                proc.terminate()
    print("PASS: browser encrypted history, restore, single writer, offline reopening after logout, offline draft and resync, abandoned branch preservation and restore.")

if __name__=="__main__":
    run()

