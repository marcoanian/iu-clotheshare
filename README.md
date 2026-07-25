# ClotheShare

ClotheShare is a fictional clothing donation registration web application
developed as part of the IU International University course
"Programming Web Application Interfaces".

## Project Purpose

The application demonstrates a web-based registration process for clothing
donations. Users can choose between delivering a donation directly to a local
office or requesting collection by a donation vehicle.

This project is a fictional university case study. No real donations are
collected and no real organization is represented.

## Features

- Clothing donation registration
- Office drop-off and collection options
- Dynamic address fields
- Postal-code validation for collection requests
- Donation confirmation page
- Responsive layout for desktop, tablet and smartphone
- German and English user interface
- Language selection stored locally in the browser
- Local browser storage for optional registration saving
- Contact page
- Location and opening-hours page
- Privacy and imprint pages
- Automated browser tests

## Technologies

- HTML5
- CSS3
- JavaScript
- Bootstrap
- JSON-based translations
- Web Storage API
  - sessionStorage
  - localStorage
- pytest
- Playwright

## Project Structure

```text
iu-clotheshare/
├── index.html
├── register.html
├── confirmation.html
├── style.css
├── script.js
├── assets/
│   ├── img/
│   │   └── logo.png
│   └── i18n/
│       └── translation.json
├── public/
│   ├── contact.html
│   ├── map.html
│   ├── datenschutz.html
│   └── impressum.html
└── test/
