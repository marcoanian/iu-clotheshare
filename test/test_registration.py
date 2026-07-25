import json
import re

from playwright.sync_api import Page, expect


BASE_URL = "http://127.0.0.1:8001"


def open_registration_page(page: Page) -> None:
    """Open the donation registration page."""
    page.goto(f"{BASE_URL}/register.html")


def fill_common_registration_fields(page: Page) -> None:
    """Fill fields required for both registration methods."""
    page.get_by_label("Type of clothing").select_option(
        "jackets"
    )

    page.get_by_label("Crisis region").select_option(
        "region-north"
    )


def test_pickup_address_is_hidden_initially(page: Page) -> None:
    """Check that pickup address fields are initially hidden."""
    open_registration_page(page)

    pickup_section = page.locator(
        "#pickup-address-section"
    )

    expect(pickup_section).to_be_hidden()


def test_pickup_selection_shows_address_fields(
    page: Page,
) -> None:
    """Check that pickup enables the address section."""
    open_registration_page(page)

    page.get_by_label(
        "Collection by donation vehicle"
    ).check()

    pickup_section = page.locator(
        "#pickup-address-section"
    )

    expect(pickup_section).to_be_visible()

    street_required = page.get_by_label("Street").evaluate(
        "element => element.required"
    )

    postal_code_required = page.get_by_label(
        "Postal code"
    ).evaluate(
        "element => element.required"
    )

    assert street_required is True
    assert postal_code_required is True


def test_office_drop_off_hides_address_fields(
    page: Page,
) -> None:
    """Check that office drop-off does not require an address."""
    open_registration_page(page)

    page.get_by_label(
        "Collection by donation vehicle"
    ).check()

    expect(
        page.locator("#pickup-address-section")
    ).to_be_visible()

    page.get_by_label(
        "Drop-off at our office"
    ).check()

    expect(
        page.locator("#pickup-address-section")
    ).to_be_hidden()


def test_invalid_pickup_postal_code_is_rejected(
    page: Page,
) -> None:
    """Check that a pickup outside the allowed postal area fails."""
    open_registration_page(page)

    page.get_by_label(
        "Collection by donation vehicle"
    ).check()

    fill_common_registration_fields(page)

    page.get_by_label("Street").fill(
        "Example Street"
    )

    page.get_by_label("House number").fill(
        "12"
    )

    page.get_by_label("Postal code").fill(
        "22041"
    )

    page.get_by_label("City").fill(
        "Berlin"
    )

    page.get_by_role(
        "button",
        name="Register donation",
    ).click()

    expect(
        page.locator("#postal-code-message")
    ).to_contain_text(
        "must begin with 10"
    )

    expect(page).to_have_url(
        f"{BASE_URL}/register.html"
    )


def test_valid_pickup_registration(
    page: Page,
) -> None:
    """Check a successful pickup registration."""
    open_registration_page(page)

    page.get_by_label(
        "Collection by donation vehicle"
    ).check()

    fill_common_registration_fields(page)

    page.get_by_label("Street").fill(
        "Example Street"
    )

    page.get_by_label("House number").fill(
        "12"
    )

    page.get_by_label("Postal code").fill(
        "10999"
    )

    page.get_by_label("City").fill(
        "Berlin"
    )

    page.get_by_role(
        "button",
        name="Register donation",
    ).click()

    expect(page).to_have_url(
        f"{BASE_URL}/confirmation.html"
    )

    expect(
        page.locator("#confirmation-method")
    ).to_have_text(
        "Collection by donation vehicle"
    )

    expect(
        page.locator("#confirmation-clothing")
    ).to_have_text(
        "Jackets and coats"
    )

    expect(
        page.locator("#confirmation-region")
    ).to_have_text(
        "Northern Relief Region"
    )

    expect(
        page.locator("#confirmation-location")
    ).to_have_text(
        "Example Street 12, 10999 Berlin"
    )


def test_successful_office_registration(
    page: Page,
) -> None:
    """Check a successful office drop-off registration."""
    open_registration_page(page)

    page.get_by_label(
        "Drop-off at our office"
    ).check()

    fill_common_registration_fields(page)

    page.get_by_role(
        "button",
        name="Register donation",
    ).click()

    expect(page).to_have_url(
        f"{BASE_URL}/confirmation.html"
    )

    expect(
        page.locator("#confirmation-method")
    ).to_have_text(
        "Drop-off at our office"
    )

    expect(
        page.locator("#confirmation-clothing")
    ).to_have_text(
        "Jackets and coats"
    )

    expect(
        page.locator("#confirmation-region")
    ).to_have_text(
        "Northern Relief Region"
    )

    expect(
        page.locator("#confirmation-location")
    ).to_contain_text(
        "ClotheShare Office"
    )


def test_confirmation_contains_date_and_time(
    page: Page,
) -> None:
    """Check that confirmation contains date and time."""
    open_registration_page(page)

    page.get_by_label(
        "Drop-off at our office"
    ).check()

    fill_common_registration_fields(page)

    page.get_by_role(
        "button",
        name="Register donation",
    ).click()

    expect(page).to_have_url(
        f"{BASE_URL}/confirmation.html"
    )

    expect(
        page.locator("#confirmation-date")
    ).to_have_text(
        re.compile(r".+")
    )

    expect(
        page.locator("#confirmation-time")
    ).to_have_text(
        re.compile(r"\d{2}:\d{2}:\d{2}")
    )


def test_registration_can_be_saved(
    page: Page,
) -> None:
    """Check that a registration can be saved in localStorage."""
    open_registration_page(page)

    page.get_by_label(
        "Drop-off at our office"
    ).check()

    fill_common_registration_fields(page)

    page.get_by_role(
        "button",
        name="Register donation",
    ).click()

    expect(page).to_have_url(
        f"{BASE_URL}/confirmation.html"
    )

    page.get_by_role(
        "button",
        name="Save registration",
    ).click()

    expect(
        page.locator("#save-status")
    ).to_contain_text(
        "saved successfully"
    )

    stored_data = page.evaluate(
        """
        () => localStorage.getItem(
            "clotheshareSavedRegistrations"
        )
        """
    )

    assert stored_data is not None

    registrations = json.loads(stored_data)

    assert len(registrations) == 1
    assert registrations[0]["clothingType"] == "jackets"
    assert registrations[0]["crisisRegion"] == "region-north"
    assert registrations[0]["donationMethod"] == "office"