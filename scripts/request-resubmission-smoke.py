"""Actual /request UI regression with only synthetic HTTP responses."""
import json
import os
import sys
import time
from urllib.parse import urlencode, urlparse

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
ORIGIN = urlparse(BASE).netloc
URL = BASE + "/request?" + urlencode({"service": "الحلول الرقمية"})
WIDTHS = (360, 390, 1440)


def run(browser, width):
    context = browser.new_context(
        viewport={"width": width, "height": 900},
        device_scale_factor=1,
        reduced_motion="reduce",
        service_workers="block",
    )
    rpc = []
    errors = []

    def mock(route):
        request = route.request
        url = urlparse(request.url)
        # No third-party traffic (including Google Sheets, WhatsApp, email).
        if url.netloc != ORIGIN:
            route.abort()
        elif url.path.startswith("/test-supabase/"):
            if "/rpc/" in url.path:
                name = url.path.split("/rpc/")[-1]
                data = request.post_data_json if request.method == "POST" else None
                rpc.append({"rpc": name, "data": data or {}})
                response = (
                    "11111111-1111-4111-8111-111111111111"
                    if name in ("save_lead_draft", "submit_lead_draft")
                    else []
                )
                route.fulfill(status=200, json=response)
            else:
                route.fulfill(status=200, json=[])
        elif request.method not in ("GET", "HEAD"):
            # Auxiliary server-functions are deliberately not executed.
            route.fulfill(status=503, json={"synthetic": "disabled"})
        else:
            route.continue_()

    context.route("**/*", mock)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    result = {"width": width, "pass": False}
    try:
        page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        form = page.locator("#request form")
        form.wait_for(timeout=30000)
        # A real React event must be handled before typing into SSR markup.
        stage = form.locator("fieldset").first.locator("button").first
        deadline = time.monotonic() + 55
        while time.monotonic() < deadline:
            stage.click(timeout=5000)
            page.wait_for_timeout(300)
            if stage.get_attribute("aria-pressed") == "true":
                break
            page.wait_for_timeout(700)
        assert stage.get_attribute("aria-pressed") == "true", "hydration not confirmed"
        assert form.locator("select").nth(0).input_value() == "ai-digital-solutions"
        first = form.locator("input").nth(0)
        phone = form.locator("input").nth(1)
        send = form.locator("button[type=submit]")
        receipt = page.get_by_text("تم استلام طلبك بنجاح", exact=False)

        first.fill("Synthetic Customer A")
        phone.fill("0500000000")
        send.click()
        receipt.wait_for(timeout=15000)
        count1 = len([x for x in rpc if x["rpc"] == "submit_lead_draft"])

        first.fill("Synthetic Customer B")
        phone.fill("0500000001")
        send.click()
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            if len([x for x in rpc if x["rpc"] == "submit_lead_draft"]) == 2:
                if not send.is_disabled() and first.input_value() == "" and receipt.is_visible():
                    break
            page.wait_for_timeout(200)

        submitted = [x["data"] for x in rpc if x["rpc"] == "submit_lead_draft"]
        saved = [x["data"] for x in rpc if x["rpc"] == "save_lead_draft"]
        tokens = [x.get("_token") for x in submitted]
        names = [x.get("_name") for x in submitted]
        result.update(
            first_submissions=count1,
            total_submissions=len(submitted),
            names=names,
            distinct_tokens=len(set(tokens)),
            second_autosaved=any(
                x.get("_name") == "Synthetic Customer B"
                and len(tokens) == 2
                and x.get("_token") == tokens[1]
                for x in saved
            ),
            sending_disabled=send.is_disabled(),
            second_receipt=receipt.is_visible() and first.input_value() == "",
            page_errors=errors,
        )
        result["pass"] = (
            count1 == 1
            and names == ["Synthetic Customer A", "Synthetic Customer B"]
            and len(set(tokens)) == 2
            and all(tokens)
            and result["second_autosaved"]
            and not result["sending_disabled"]
            and result["second_receipt"]
            and not errors
        )
    except Exception as error:
        result.update(error=str(error), page_errors=errors)
    finally:
        context.close()
    return result


if __name__ == "__main__":
    with sync_playwright() as playwright:
        binary = os.environ.get("CHROMIUM_EXECUTABLE")
        browser = playwright.chromium.launch(
            **({"executable_path": binary} if binary else {}),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
        )
        results = []
        for width in WIDTHS:
            result = run(browser, width)
            results.append(result)
            print(json.dumps(result, ensure_ascii=False), flush=True)
        browser.close()
    sys.exit(0 if all(result["pass"] for result in results) else 1)
