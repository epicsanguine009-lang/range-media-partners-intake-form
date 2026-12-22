# Range Media Partners — Client & Request Intake Form

Interactive, conditional intake form for **Range Media Partners** (pre-filled requester: **BARBARA KAIL**).

## Key Features
- **Core Flow**: Starts directly at `01 Your Request` (with `BARBARA KAIL` pre-filled in header & exports — `Who You Are` is skipped).
- **Request Types**: Includes **`Private Meeting / Union`** (with age 18+ check, prior contact, message, verification link, and required anti-scam/boundary acknowledgments — skips commercial Deliverables & Budget sections), plus Brand Partnership, Media Interview / Podcast, Speaking Engagement, Corporate/Private Event, Charity / Fundraising Appearance, and Creative Collaboration.
- **Conditional Branches (`A`–`E`)**: Organization Details (`A`), Request-Specific Context (`B`), Timing/Venue/Virtual Logistics (`C`), Deliverables & Media (`D`), and Budget/Travel/NDA (`E`).
- **Browse Freely**: **`Browse All` / `Smart Flow`** toggle, always-clickable section pills, and **`← Prev` / `Next →`** buttons let you inspect every section without filling required fields.
- **Electronic Signature Pad**: Draw (HiDPI canvas with Undo/Clear) or Type (cursive preview rasterized to PNG).
- **Auto-Save, Exports & Print**: Browser draft auto-save (`localStorage`), **Saved Submissions** drawer, **CSV** / **JSON** downloads, and clean A4 **Print / PDF** stylesheet.
- **Email Delivery Ready**: Built-in `FormData` submission supporting real file attachments + signature PNG via **Formspree** (`emailEndpoint` in `docs/index.html` / `portable/index.html`, or `EMAIL_ENDPOINT` in `src/utils/emailSubmit.js`).

## Files & Editing
- **`docs/index.html`** *(live site)* & **`portable/index.html`**: Single self-contained HTML file (zero dependencies). Edit the `FORM_CONFIG` object inside the `<script>` tag to change questions, options, logo, requester name, colors, or `emailEndpoint`.
- **`form-config.json`**: Universal JSON schema of all sections and fields.
- **`EDITING_GUIDE.md`**: Detailed web-builder & developer handoff guide.
- **`src/`**: Full React + Vite source project (`npm install && npm run dev`).

## Connecting a Custom Domain
In GitHub: **Settings → Pages → Custom domain**, enter your domain (e.g. `intake.yourdomain.com`), add the DNS record shown at your registrar, and enable **Enforce HTTPS**.
