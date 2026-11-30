# Website accessibility review — 30 November 2026

## Standard and scope

[Israeli accessibility service regulations](https://www.btl.gov.il/Laws1/02_0041_100100.pdf) refer to [SI 5568 Part 1 (September 2023)](https://www.gov.il/BlobFolder/legalinfo/israeli_accessibility_standards_pdf/he/sitedocs_si-5568-1-september-2023.pdf). Regulation 35A calls for Level AA for covered web services, subject to the regulations. The published standard is based on WCAG 2.0 with Israeli amendments, including section headings. Regulation 35B addresses accessible authoring controls for third-party content, including fields for image descriptions. Regulation 35E calls for a prominent statement with the accommodations provided and contact details for requests or reports, including coordinator details if required.

This was a technical review of the current React site using Chromium and the repository’s real PostgreSQL browser fixtures. No automated violations were detected across the sampled screens: public entry, registration, the default verification screen, the statement, room and inbox, profile editing and viewing, chat consent, session negotiation, paired play consent, private entry, and the private dashboard. The browser tests also exercise keyboard navigation and focus, Hebrew/English, reduced motion, mobile layouts including a 320 px public entrance, and photo upload, description, and removal. Rendered textarea foreground and background colors were checked separately for 4.5:1 contrast where the scanner could not determine it.

## Changes

- Added keyboard skip links and identifiable main landmarks in both modes.
- Added a bilingual accessibility statement linked from both modes, with the operator-provided email as the default and optional deployment overrides.
- Added a labeled optional photo description. It is used as the photo’s text alternative; a localized nickname-based label is used when no description was supplied.
- Exposed the existing ID-document option as an alternative to timed camera movements and fixed the offline retry so it works without inline JavaScript.
- Fixed unlabeled controls in `/legacy/`, added keyboard navigation with focus on the selected view, exposed status messages to assistive technology, and linked the demo to the main statement. Chromium coverage includes demo setup, mission authoring, and boundaries.

## Remaining before a compliance claim

- Keep the published inbox monitored and establish how the operator handles requests. Provide the coordinator’s name and contact details if required (`HR_ACCESSIBILITY_COORDINATOR`). Deployment overrides are available through `HR_ACCESSIBILITY_EMAIL` and `HR_ACCESSIBILITY_PHONE`.
- Complete manual checks on the deployed site with assistive technology (for example NVDA and VoiceOver), browser zoom and text enlargement, and real authentication, verification, administration and end-to-end user workflows. The fixture scans do not certify those workflows, the external provider pages, or each game state. Some elements on layered backgrounds still need manual contrast checks.
- The linked `/legacy/` demo is a separate archived prototype. Its revised controls were checked in the browser, but its complete workflows still need assistive-technology testing.
- Confirm applicability and any operator-specific obligations or exemptions separately. No full conformance claim is made in the statement.

## Repeat the automated review

Build the app, set `HR_AXE_SCRIPT` to the absolute path of an axe-core JavaScript file, and run `npm run test:public-browser` and `npm run test:private-ux`. The tests fail on detected WCAG A/AA violations in the scanned states and log findings that require human review. They also run their normal flow assertions when axe-core is not configured.
