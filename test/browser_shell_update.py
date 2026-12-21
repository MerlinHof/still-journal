"""Regression: an old open mobile tab must not hold back the new offline shell."""
import os
import shutil
import socket
import subprocess
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    url = f"http://127.0.0.1:{sock.getsockname()[1]}"
with tempfile.TemporaryDirectory() as temp:
    site = Path(temp)
    shutil.copytree(root / "public", site / "public")
    shutil.copy(root / "server.py", site)
    shutil.copy(root / "maintenance.py", site)
    sw = site / "public" / "sw.js"
    index = site / "public" / "index.html"
    new_sw, new_index = sw.read_text(), index.read_text()
    sw.write_text(new_sw.replace("v18", "v17").replace("await self.skipWaiting();", ""))
    index.write_text(new_index.replace("<body>", '<body data-test-shell="old">'))
    env = {**os.environ, "PORT": url.rsplit(":",1)[1], "DATA_DIR": str(site / "data"),
           "PUBLIC_ORIGIN": url, "STILL_ENV": "test"}
    with subprocess.Popen([sys.executable, "server.py"], cwd=site, env=env,
                          stdout=subprocess.PIPE, text=True) as proc:
        try:
            assert "listening" in proc.stdout.readline()
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),args=["--no-sandbox"])
                context = browser.new_context(viewport={"width":390,"height":750},is_mobile=True,has_touch=True)
                first = context.new_page()
                first.goto(url)
                first.wait_for_function("() => !!navigator.serviceWorker.controller")
                assert first.locator("body").get_attribute("data-test-shell") == "old"
                # Model an install failure first: the current shell stays usable.
                index.write_text(new_index)
                (site / "public" / "today-cues.js").rename(site / "today-cues.js")
                sw.write_text(new_sw)
                first.evaluate("async () => (await navigator.serviceWorker.ready).update()")
                first.wait_for_function("""async () => {
                  const reg = await navigator.serviceWorker.getRegistration();
                  return !reg.installing && !reg.waiting;
                }""")
                assert first.evaluate("caches.has('still-shell-v17')")
                (site / "today-cues.js").rename(site / "public" / "today-cues.js")
                first.evaluate("async () => (await navigator.serviceWorker.ready).update()")
                first.wait_for_function("""async () => await caches.has('still-shell-v18') && !await caches.has('still-shell-v17')""")
                assert first.locator("body").get_attribute("data-test-shell") == "old", "Updating shouldn't reload an open journal"
                # Wait until this client is claimed, not just until activate starts.
                first.wait_for_function("""async () => {
                  const reg = await navigator.serviceWorker.getRegistration();
                  return reg.active?.state === 'activated' && navigator.serviceWorker.controller === reg.active;
                }""")
                second = context.new_page()
                second.goto(url)
                second.wait_for_function("() => !!navigator.serviceWorker.controller")
                context.set_offline(True)
                second.reload()
                assert second.locator("body").get_attribute("data-test-shell") is None
                assert second.evaluate("async () => (await fetch('/today-cues.js')).ok")
                print("PASS: failed update retains old shell; next successful update works offline with old tab open.")
        finally:
            proc.terminate()
