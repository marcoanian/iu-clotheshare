import pytest

from playwright.sync_api import Page, expect


BASE_URL = "http://127.0.0.1:8001"


PAGES = [
    "/index.html",
    "/register.html",
    "/confirmation.html",
    "/public/contact.html",
    "/public/map.html",
    "/public/datenschutz.html",
    "/public/impressum.html",
]


@pytest.mark.parametrize("path", PAGES)
def test_page_loads_successfully(page: Page, path: str) -> None:
    """Check that every project page can be loaded."""
    response = page.goto(
        f"{BASE_URL}{path}",
        wait_until="domcontentloaded",
    )

    assert response is not None
    assert response.ok

    expect(page.locator("body")).to_be_visible()


def test_home_page_title(page: Page) -> None:
    """Check the title of the home page."""
    page.goto(f"{BASE_URL}/index.html")

    expect(page).to_have_title("Welcome to ClotheShare")


def test_home_page_logo_is_visible(page: Page) -> None:
    """Check that the ClotheShare logo is visible."""
    page.goto(f"{BASE_URL}/index.html")

    logo = page.get_by_alt_text("ClotheShare logo")

    expect(logo).to_be_visible()


def test_main_navigation_is_visible(page: Page) -> None:
    """Check that the main navigation is available."""
    page.goto(f"{BASE_URL}/index.html")

    navigation = page.get_by_role(
        "navigation",
        name="Main navigation",
    )

    expect(navigation).to_be_visible()

    expect(
        navigation.get_by_role("link", name="Home")
    ).to_be_visible()

    expect(
        navigation.get_by_role("link", name="Map")
    ).to_be_visible()

    expect(
        navigation.get_by_role("link", name="Contact")
    ).to_be_visible()

    expect(
        navigation.get_by_role("link", name="Privacy")
    ).to_be_visible()

    expect(
        navigation.get_by_role("link", name="Imprint")
    ).to_be_visible()


def test_footer_is_visible(page: Page) -> None:
    """Check that the footer and legal links are visible."""
    page.goto(f"{BASE_URL}/index.html")

    footer = page.locator("footer")

    expect(footer).to_be_visible()
    expect(footer).to_contain_text("2026 ClotheShare")

    expect(
        footer.get_by_role("link", name="Privacy")
    ).to_be_visible()

    expect(
        footer.get_by_role("link", name="Imprint")
    ).to_be_visible()


@pytest.mark.parametrize(
    "width,height",
    [
        (375, 667),
        (768, 1024),
        (1440, 900),
    ],
)
def test_home_page_has_no_horizontal_overflow(
    page: Page,
    width: int,
    height: int,
) -> None:
    """Check the home page at phone, tablet and desktop sizes."""
    page.set_viewport_size(
        {
            "width": width,
            "height": height,
        }
    )

    page.goto(f"{BASE_URL}/index.html")

    has_horizontal_overflow = page.evaluate(
        """
        () => {
            const documentElement = document.documentElement;

            return (
                documentElement.scrollWidth >
                documentElement.clientWidth
            );
        }
        """
    )

    assert has_horizontal_overflow is False