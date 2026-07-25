"use strict";

const CURRENT_REGISTRATION_KEY = "clotheshareCurrentRegistration";
const SAVED_REGISTRATIONS_KEY = "clotheshareSavedRegistrations";

document.addEventListener("DOMContentLoaded", () => {
    initializeRegistrationPage();
    initializeConfirmationPage();
});

/**
 * Initializes the donation registration form.
 */
function initializeRegistrationPage() {
    const donationForm = document.getElementById("donation-form");

    if (!donationForm) {
        return;
    }

    const donationMethodInputs = donationForm.querySelectorAll(
        'input[name="donation_method"]'
    );

    const pickupAddressSection = document.getElementById(
        "pickup-address-section"
    );

    const postalCodeInput = document.getElementById("postal-code");
    const postalCodeMessage = document.getElementById(
        "postal-code-message"
    );

    const clothingTypeSelect = document.getElementById("clothing-type");
    const crisisRegionSelect = document.getElementById("crisis-region");

    if (
        !pickupAddressSection ||
        !postalCodeInput ||
        !postalCodeMessage ||
        !clothingTypeSelect ||
        !crisisRegionSelect
    ) {
        console.error("Required registration form elements are missing.");
        return;
    }

    const pickupAddressInputs = pickupAddressSection.querySelectorAll("input");

    /**
     * Shows or hides the collection address fields.
     */
    function updateDonationMethod() {
        const selectedMethod = donationForm.querySelector(
            'input[name="donation_method"]:checked'
        );

        const pickupSelected = selectedMethod?.value === "pickup";

        pickupAddressSection.hidden = !pickupSelected;

        pickupAddressInputs.forEach((input) => {
            input.required = pickupSelected;

            if (!pickupSelected) {
                input.value = "";
                input.setCustomValidity("");
            }
        });

        postalCodeMessage.textContent = "";
    }

    donationMethodInputs.forEach((input) => {
        input.addEventListener("change", updateDonationMethod);
    });

    postalCodeInput.addEventListener("input", () => {
        postalCodeInput.value = postalCodeInput.value
            .replace(/\D/g, "")
            .slice(0, 5);

        postalCodeInput.setCustomValidity("");
        postalCodeMessage.textContent = "";
    });

    donationForm.addEventListener("reset", () => {
        window.setTimeout(updateDonationMethod, 0);
    });

    donationForm.addEventListener("submit", (event) => {
        event.preventDefault();

        updateDonationMethod();

        const selectedMethod = donationForm.querySelector(
            'input[name="donation_method"]:checked'
        );

        if (!selectedMethod) {
            donationForm.reportValidity();
            return;
        }

        const pickupSelected = selectedMethod.value === "pickup";

        if (pickupSelected) {
            const officePostalCode =
                donationForm.dataset.officePostalCode ?? "";

            const enteredPostalCode = postalCodeInput.value.trim();

            if (!/^\d{5}$/.test(enteredPostalCode)) {
                const message = "Please enter a valid five-digit postal code.";

                postalCodeInput.setCustomValidity(message);
                postalCodeMessage.textContent = message;
                postalCodeInput.reportValidity();
                return;
            }

            const officePostalPrefix = officePostalCode.slice(0, 2);
            const enteredPostalPrefix = enteredPostalCode.slice(0, 2);

            if (officePostalPrefix !== enteredPostalPrefix) {
                const message =
                    `Collection is unavailable for this postal code. ` +
                    `The postal code must begin with ${officePostalPrefix}.`;

                postalCodeInput.setCustomValidity(message);
                postalCodeMessage.textContent = message;
                postalCodeInput.reportValidity();
                return;
            }

            postalCodeInput.setCustomValidity("");
            postalCodeMessage.textContent =
                "Collection is available for this address.";
        }

        if (!donationForm.checkValidity()) {
            donationForm.reportValidity();
            return;
        }

        const clothingOption =
            clothingTypeSelect.options[clothingTypeSelect.selectedIndex];

        const crisisRegionOption =
            crisisRegionSelect.options[crisisRegionSelect.selectedIndex];

        const registration = createRegistrationData({
            donationForm,
            selectedMethod,
            clothingTypeSelect,
            clothingOption,
            crisisRegionSelect,
            crisisRegionOption
        });

        sessionStorage.setItem(
            CURRENT_REGISTRATION_KEY,
            JSON.stringify(registration)
        );

        window.location.href = "./confirmation.html";
    });

    updateDonationMethod();
}

/**
 * Creates a registration object from the validated form values.
 */
function createRegistrationData({
    donationForm,
    selectedMethod,
    clothingTypeSelect,
    clothingOption,
    crisisRegionSelect,
    crisisRegionOption
}) {
    const pickupSelected = selectedMethod.value === "pickup";

    let location;
    let address = null;

    if (pickupSelected) {
        const street = getTrimmedInputValue("street");
        const houseNumber = getTrimmedInputValue("house-number");
        const postalCode = getTrimmedInputValue("postal-code");
        const city = getTrimmedInputValue("city");

        location = `${street} ${houseNumber}, ${postalCode} ${city}`;

        address = {
            street,
            houseNumber,
            postalCode,
            city
        };
    } else {
        location =
            "ClotheShare Office, Donation Street 10, " +
            "10115 Berlin, Germany";
    }

    return {
        id: createRegistrationId(),
        donationMethod: selectedMethod.value,
        donationMethodLabel: pickupSelected
            ? "Collection by donation vehicle"
            : "Drop-off at our office",
        clothingType: clothingTypeSelect.value,
        clothingTypeLabel: clothingOption.textContent.trim(),
        crisisRegion: crisisRegionSelect.value,
        crisisRegionLabel: crisisRegionOption.textContent.trim(),
        location,
        address,
        officePostalCode: donationForm.dataset.officePostalCode ?? "",
        createdAt: new Date().toISOString()
    };
}

/**
 * Returns a trimmed input value.
 */
function getTrimmedInputValue(elementId) {
    const input = document.getElementById(elementId);

    return input instanceof HTMLInputElement
        ? input.value.trim()
        : "";
}

/**
 * Creates a unique registration identifier.
 */
function createRegistrationId() {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return crypto.randomUUID();
    }

    return `registration-${Date.now()}`;
}

/**
 * Initializes the confirmation page.
 */
function initializeConfirmationPage() {
    const confirmationPage = document.getElementById("confirmation-page");

    if (!confirmationPage) {
        return;
    }

    const confirmationContent = document.getElementById(
        "confirmation-content"
    );

    const confirmationError = document.getElementById(
        "confirmation-error"
    );

    const saveButton = document.getElementById(
        "save-registration-button"
    );

    const newRegistrationButton = document.getElementById(
        "new-registration-button"
    );

    const saveStatus = document.getElementById("save-status");

    if (
        !confirmationContent ||
        !confirmationError ||
        !saveButton ||
        !newRegistrationButton ||
        !saveStatus
    ) {
        console.error("Required confirmation page elements are missing.");
        return;
    }

    const registration = readCurrentRegistration();

    if (!registration) {
        confirmationContent.hidden = true;
        confirmationError.hidden = false;
        return;
    }

    displayRegistration(registration);

    confirmationError.hidden = true;
    confirmationContent.hidden = false;

    if (isRegistrationAlreadySaved(registration.id)) {
        saveButton.disabled = true;
        saveStatus.textContent =
            "This registration is already saved in this browser.";
    }

    saveButton.addEventListener("click", () => {
        try {
            saveRegistration(registration);

            saveButton.disabled = true;
            saveStatus.textContent =
                "Registration saved successfully in this browser.";
        } catch (error) {
            console.error(error);

            saveStatus.textContent =
                "The registration could not be saved.";
        }
    });

    newRegistrationButton.addEventListener("click", () => {
        sessionStorage.removeItem(CURRENT_REGISTRATION_KEY);
        window.location.href = "./register.html";
    });
}

/**
 * Reads the current registration from session storage.
 */
function readCurrentRegistration() {
    const storedRegistration = sessionStorage.getItem(
        CURRENT_REGISTRATION_KEY
    );

    if (!storedRegistration) {
        return null;
    }

    try {
        return JSON.parse(storedRegistration);
    } catch (error) {
        console.error("Invalid registration data.", error);
        return null;
    }
}

/**
 * Displays the registration data safely.
 */
function displayRegistration(registration) {
    const registrationDate = new Date(registration.createdAt);

    const formattedDate = new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(registrationDate);

    const formattedTime = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }).format(registrationDate);

    setTextContent(
        "confirmation-reference",
        registration.id
    );

    setTextContent(
        "confirmation-method",
        registration.donationMethodLabel
    );

    setTextContent(
        "confirmation-clothing",
        registration.clothingTypeLabel
    );

    setTextContent(
        "confirmation-region",
        registration.crisisRegionLabel
    );

    setTextContent(
        "confirmation-date",
        formattedDate
    );

    setTextContent(
        "confirmation-time",
        formattedTime
    );

    setTextContent(
        "confirmation-location",
        registration.location
    );
}

/**
 * Safely inserts plain text into an element.
 */
function setTextContent(elementId, value) {
    const element = document.getElementById(elementId);

    if (element) {
        element.textContent = String(value ?? "");
    }
}

/**
 * Saves a registration permanently in local storage.
 */
function saveRegistration(registration) {
    const registrations = readSavedRegistrations();

    const alreadySaved = registrations.some(
        (item) => item.id === registration.id
    );

    if (!alreadySaved) {
        registrations.push(registration);
    }

    localStorage.setItem(
        SAVED_REGISTRATIONS_KEY,
        JSON.stringify(registrations)
    );
}

/**
 * Reads all permanently saved registrations.
 */
function readSavedRegistrations() {
    const storedRegistrations = localStorage.getItem(
        SAVED_REGISTRATIONS_KEY
    );

    if (!storedRegistrations) {
        return [];
    }

    try {
        const parsedRegistrations = JSON.parse(storedRegistrations);

        return Array.isArray(parsedRegistrations)
            ? parsedRegistrations
            : [];
    } catch (error) {
        console.error("Invalid saved registration data.", error);
        return [];
    }
}

/**
 * Checks whether a registration is already permanently saved.
 */
function isRegistrationAlreadySaved(registrationId) {
    return readSavedRegistrations().some(
        (registration) => registration.id === registrationId
    );
}

// ------------------------------------------------------------
// Language / translation system
// ------------------------------------------------------------

const LANGUAGE_STORAGE_KEY = "clotheshareLanguage";

let translationData = {};

async function initTranslations() {
    const translationPath = document.body.dataset.i18nSrc;

    if (!translationPath) {
        console.warn("No translation file configured for this page.");
        return;
    }

    try {
        const response = await fetch(translationPath);

        if (!response.ok) {
            throw new Error(
                `Could not load translation file: ${response.status}`
            );
        }

        translationData = await response.json();

        const savedLanguage =
            localStorage.getItem(LANGUAGE_STORAGE_KEY) || "en";

        applyLanguage(savedLanguage);

        // Connect EN / DE buttons
        document
            .querySelectorAll("[data-language]")
            .forEach((button) => {
                button.addEventListener("click", () => {
                    const language = button.dataset.language;

                    localStorage.setItem(
                        LANGUAGE_STORAGE_KEY,
                        language
                    );

                    applyLanguage(language);
                });
            });

    } catch (error) {
        console.error("Translation system error:", error);
    }
}


function applyLanguage(language) {
    const translations = translationData[language];

    if (!translations) {
        console.error(
            `No translations found for language: ${language}`
        );
        return;
    }

    // Change document language
    document.documentElement.lang = language;

    // Normal visible text
    document
        .querySelectorAll("[data-i18n]")
        .forEach((element) => {
            const key = element.dataset.i18n;

            if (translations[key] !== undefined) {
                element.textContent = translations[key];
            } else {
                console.warn(`Missing translation key: ${key}`);
            }
        });

    // Input / textarea placeholders
    document
        .querySelectorAll("[data-i18n-placeholder]")
        .forEach((element) => {
            const key = element.dataset.i18nPlaceholder;

            if (translations[key] !== undefined) {
                element.placeholder = translations[key];
            }
        });

    // aria-label attributes
    document
        .querySelectorAll("[data-i18n-aria-label]")
        .forEach((element) => {
            const key = element.dataset.i18nAriaLabel;

            if (translations[key] !== undefined) {
                element.setAttribute(
                    "aria-label",
                    translations[key]
                );
            }
        });

    // Image alt text
    document
        .querySelectorAll("[data-i18n-alt]")
        .forEach((element) => {
            const key = element.dataset.i18nAlt;

            if (translations[key] !== undefined) {
                element.alt = translations[key];
            }
        });

    // Highlight active language button
    document
        .querySelectorAll("[data-language]")
        .forEach((button) => {
            const isActive =
                button.dataset.language === language;

            button.setAttribute(
                "aria-pressed",
                String(isActive)
            );
        });
}


// Because script.js is loaded with "defer",
// the HTML already exists when this executes.
initTranslations();