import os
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "shots")
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1600, "height": 900})
    page.goto("http://localhost:5173")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(5000)
    page.screenshot(path=os.path.join(OUT, "00_initial.png"))

    # 打开"重点区域"模块
    page.get_by_role("button", name="重点区域").click()
    page.wait_for_timeout(2000)
    page.screenshot(path=os.path.join(OUT, "01_region.png"))

    # 点击杭州湾
    page.get_by_text("杭州湾", exact=True).first.click()
    page.wait_for_timeout(2500)
    page.screenshot(path=os.path.join(OUT, "02_bay.png"))

    # 点击杭州湾渔场
    page.get_by_text("杭州湾渔场", exact=True).first.click()
    page.wait_for_timeout(4500)
    page.screenshot(path=os.path.join(OUT, "03_profile.png"))

    # 切换叶绿素
    page.get_by_role("button", name="叶绿素 a").click()
    page.wait_for_timeout(4000)
    page.screenshot(path=os.path.join(OUT, "04_chl.png"))

    browser.close()
    print("done, shots in", OUT)
