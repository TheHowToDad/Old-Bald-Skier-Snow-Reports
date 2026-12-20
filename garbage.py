"""Log in to the Vosker web app, grab the camera image and save it as current.jpg.

Login details come from GitHub secrets (VOSKER_EMAIL, VOSKER_PASSWORD), never from this file.
Committing is done by the workflow, not by this script.
"""
import os, sys
import requests
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

EMAIL = os.environ.get("VOSKER_EMAIL")
PASSWORD = os.environ.get("VOSKER_PASSWORD")
if not EMAIL or not PASSWORD:
    sys.exit("::error::Secrets VOSKER_EMAIL and VOSKER_PASSWORD are not set")

opts = webdriver.ChromeOptions()
for arg in ("--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--window-size=1400,1000"):
    opts.add_argument(arg)
driver = webdriver.Chrome(options=opts)
wait = WebDriverWait(driver, 30)


def jpg_urls():
    return [i.get_attribute("src") for i in driver.find_elements(By.XPATH, "//img[contains(@src, '.jpg')]")]


def report(stage):
    """Print what the browser sees, to make failures easy to diagnose."""
    print(f"[debug] {stage}: url={driver.current_url} title={driver.title!r}")
    try:
        text = driver.find_element(By.TAG_NAME, "body").text.strip().replace("\n", " | ")
        print(f"[debug] page text: {text[:400]}")
        driver.save_screenshot("debug.png")
    except Exception as e:
        print(f"[debug] could not capture page: {e}")


try:
    driver.get("https://webapp.vosker.com/")
    email = wait.until(EC.presence_of_element_located(
        (By.CSS_SELECTOR, "#email, input[name='email'], input[type='email']")))
    password = driver.find_element(By.CSS_SELECTOR, "#password, input[name='password'], input[type='password']")
    email.send_keys(EMAIL)
    password.send_keys(PASSWORD)
    password.send_keys(Keys.RETURN)
    print("[debug] login submitted")

    wait.until(lambda d: len(jpg_urls()) > 0)
    urls = jpg_urls()
    print(f"[debug] {len(urls)} jpg image(s) found:")
    for u in urls[:10]:
        print("   ", u)

    resp = requests.get(urls[0], timeout=30)
    ctype = resp.headers.get("content-type", "")
    # Amazon S3 labels the file "binary/octet-stream", so check the file itself: JPEGs start with FF D8 FF
    if resp.status_code != 200 or not resp.content.startswith(b"\xff\xd8\xff") or len(resp.content) < 5000:
        sys.exit(f"::error::Bad image download: HTTP {resp.status_code}, {ctype}, {len(resp.content)} bytes, starts {resp.content[:4]!r}")

    old = open("current.jpg", "rb").read() if os.path.exists("current.jpg") else b""
    if resp.content == old:
        print("Image unchanged since last run - nothing to save.")
    else:
        open("current.jpg", "wb").write(resp.content)
        print(f"Saved new current.jpg ({len(resp.content)} bytes)")
except SystemExit:
    raise
except Exception as e:
    print(f"::error::Vosker script failed: {type(e).__name__}: {str(e)[:300]}")
    report("failure")
    sys.exit(1)
finally:
    driver.quit()
