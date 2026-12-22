# Web Builder Handoff & Editing Guide

This project contains a complete **conditional Client & Talent Request Intake Form** with:

- **Pre-filled Requester**: **`BARBARA KAIL`** is included directly in the document header and exports (the `Who You Are` section is skipped so the form starts at `01 Your Request`). Change `DEFAULT_CLIENT_NAME` in `src/data/formSchema.js` or `requesterName` in `FORM_CONFIG` to update it.
- **Core Flow (Always Shown)**: Step 01 (`Your Request`)
- **Branch A (`Organization Details`)**: Shown when `bookingAs !== "Individual"`
- **Branch B (`Request-Specific Context`)**:
  - **Private Meeting / Union** *(nature, 18+ age confirmation, prior contact, message, optional verification link, preferred setting, 3 required boundary/anti-scam checkboxes, optional timing toggle — automatically skips Branches D & E)*
  - **Charity / Fundraising Appearance** *(charity/501(c)(3) number, proof file upload, cause summary)*
  - **Media Interview / Podcast** *(show/publication name & link, audience reach, proposed topics)*
  - **Brand Partnership / Pitch** *(product category, target market, timeline, exclusivity)*
- **Branch C (`Timing, Venue & Virtual Logistics`)**: Shown for non-union requests (or union requests when specific timing/setting is requested); includes in-person venue/security/minors checks and virtual platform/tech-check fields
- **Branch D (`Deliverables, Media & Usage Rights`)**: Shown when `requestType !== "Private Meeting / Union"`
- **Branch E (`Budget, Travel & NDA`)**: Shown when `requestType !== "Private Meeting / Union"` (fee/donation sub-panels, covered expenses, conditional NDA)
- **Final Step (Always Shown)**: Response deadline, supporting materials file/link, referral source, 4 required declarations, and Draw/Type electronic signature pad

## Included Formats

### 1. Single-File Portable HTML (Zero Dependencies — Easiest for Any Web Builder)
File: `portable/client-intake-form-editable.html`
- Drop directly into **WordPress, Webflow, Squarespace, Wix, Framer, cPanel, Netlify**, or open straight in any browser.
- Every question, option, label, color, and conditional rule is controlled inside **`FORM_CONFIG`** at the top of the `<script>` tag.
- Exports clean CSV (RFC 4180 + UTF-8 BOM), JSON (with PNG signature data URL), and Print/Save as PDF.

### 2. Universal JSON Spec
File: `form-config.json`
- Share with any developer or recreate in Jotform, Typeform, Tally, HubSpot, etc.

### 3. React + Vite Source Project
- `src/data/formSchema.js` — all options, defaults, `getBranches()`, dynamic required-field logic, and validation rules
- `src/App.jsx` — complete conditional UI with sticky dynamic progress rail (`Your Path`)
- `src/utils/exportUtils.js` — CSV & JSON exporters covering every branch field
- `src/components/SignaturePad.jsx` — HiDPI Draw + Type signature pad
- `src/components/SavedEntriesDrawer.jsx` — local submissions history & bulk export
- `src/index.css` — editorial paper theme, responsive layouts, and A4 `@media print` styles

Run locally:
```bash
npm install
npm run dev
```

## Connecting to Email (Built-In)
The form is already wired to send submitted fields, **real file attachments**, and the **captured signature PNG** straight to an email inbox via `FormData`:
- **Portable HTML (`portable/index.html`)**: Set `emailEndpoint` inside `FORM_CONFIG`.
- **React app (`src/utils/emailSubmit.js`)**: Set `EMAIL_ENDPOINT`.

Recommended free endpoint: **[Formspree](https://formspree.io)** (`https://formspree.io/f/YOUR_FORM_ID` — keeps your email address private and supports file uploads).
Every submission still saves a local backup copy under **Saved** in the visitor's browser.
