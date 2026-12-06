"""#91 발행 월 칸을 비우거나 바꿔도 화면이 깨지지 않는지 mock 브라우저에서 확인합니다."""

from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

import pytest
from playwright.sync_api import Page, expect


def _login_html(page: Page) -> None:
    page.get_by_role("button", name="HTML 편집", exact=True).click()
    dialog = page.get_by_role("dialog", name="HTML 편집 접속")
    dialog.get_by_label("작업 암호").fill("local-mock-placeholder")
    dialog.get_by_role("button", name="HTML 편집으로 이동").click()
    expect(page.get_by_role("heading", name="HTML 편집", exact=True).first).to_be_visible()


@pytest.mark.smoke
def test_clearing_publication_month_keeps_last_valid_month(app_page: Page) -> None:
    """월 칸을 비워도 RangeError 없이 마지막 유효 월과 목록이 유지되고, 다른 달·원래 달로 오갈 수 있습니다."""
    page_errors: list[str] = []
    digest_months: list[str] = []
    app_page.on("pageerror", lambda error: page_errors.append(str(error)))
    app_page.on(
        "request",
        lambda request: digest_months.extend(parse_qs(urlsplit(request.url).query).get("month", ["<missing>"]))
        if urlsplit(request.url).path.endswith("/api/digest-order")
        else None,
    )
    _login_html(app_page)

    month_input = app_page.get_by_label("발행 월")
    original = month_input.input_value()
    assert original == datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m")
    ready = app_page.get_by_role("button", name="E2E 동네책방")
    expect(ready).to_be_visible()

    # 1) 월 칸 비우기: 화면이 유지되고 마지막 유효 월로 돌아옵니다.
    month_input.fill("")
    expect(app_page.get_by_role("heading", name="HTML 편집", exact=True).first).to_be_visible()
    expect(month_input).to_have_value(original)
    expect(ready).to_be_visible()

    # 2) 다른 유효 월로 이동하면 그 달 기준으로 바뀌고, 원래 달로 돌아오면 목록이 다시 보입니다.
    year, month = map(int, original.split("-"))
    other = f"{year + (month == 12)}-{month % 12 + 1:02d}"
    month_input.fill(other)
    expect(month_input).to_have_value(other)
    expect(ready).to_be_hidden()
    month_input.fill(original)
    expect(month_input).to_have_value(original)
    expect(ready).to_be_visible()

    # 3) 통합본 화면에서도 비우기 뒤 화면이 유지됩니다.
    app_page.get_by_role("button", name="통합본 만들기").click()
    month_input.fill("")
    expect(app_page.get_by_role("heading", name="통합본 수록 순서")).to_be_visible()
    expect(month_input).to_have_value(original)

    assert not page_errors, f"브라우저 오류: {page_errors}"
    # 잘못된 월로 통합본 순서를 조회하지 않습니다.
    assert all(len(value) == 7 and value[4] == "-" for value in digest_months), digest_months
