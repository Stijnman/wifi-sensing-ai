"""Run with Playwright and Chromium against a running dashboard."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page()
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def respond(route):
        requests.append(route.request)
        route.fulfill(json={"content": [{"type": "text", "text": "Test reply"}]},
                      headers={"Access-Control-Allow-Origin": "*"})

    page.route("https://api.anthropic.com/v1/messages", respond)
    page.goto(os.getenv("SITE", "http://127.0.0.1:8080"))
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    page.click("#play")
    expect(page.locator("#source")).to_contain_text("Paused")
    page.click("#theme")
    page.reload()
    expect(page.locator("html")).to_have_class("light")
    page.set_viewport_size({"width": 360, "height": 800})
    page.set_input_files("#file", "sample_data/sample.csi")
    expect(page.locator("#count")).to_have_text("5")
    page.set_input_files("#file", {"name":"bad.csv","mimeType":"text/csv","buffer":b"oops"})
    expect(page.locator("#error")).to_contain_text("Line")
    page.set_input_files("#file", {"name":"private.csv","mimeType":"text/csv",
        "buffer":b'type,local_timestamp,len,data\nCSI_DATA,50000,2,"[-5,12]"\nCSI_DATA,150000,2,[0 3]'})
    expect(page.locator("#peak")).to_have_text("13")
    page.locator("input[type=checkbox]").first.check()
    expect(page.locator("#score")).to_have_text("20")
    assert not requests
    page.fill("#key","dummy-test")
    page.click("#ask")
    expect(page.locator("#response")).to_have_text("Test reply")
    expect(page.locator("#key")).to_have_value("")
    assert len(requests)==1 and requests[0].headers["x-api-key"]=="dummy-test"
    for private in ["private.csv","CSI_DATA","dummy-test","50000"]:
        assert private not in requests[0].post_data
    page.click("#play")
    expect(page.locator("#source")).to_contain_text("Live demo")
    assert not errors, errors
    print("Browser checks passed")
    browser.close()
