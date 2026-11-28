# Pretty Makeup Kigali

Mobile-first beauty salon & boutique website with an optional Express staff admin panel (`/admin`) for **Pretty Makeup Kigali** (KG 11 Avenue, Ikaze House, Kigali, Rwanda). All appointments and product orders route directly to WhatsApp (`+250 786 206 852`) with no online payment required.

---

## Features
- **Public Storefront (`/`)** *(works both on static GitHub Pages `.github.io` and full-stack Express)*:
  - Black-to-light-grey luxury hero with bespoke gold/black beauty illustration.
  - 4-tab printed salon menu (**Makeup & lessons**, **Nails & hair**, **Eyebrow tattoo**, **Facial & wax**) with one-tap **Book** pre-selection.
  - Responsive shop grid with category filters, `RWF` formatting (`Ask for price` for `0`), `Out of stock` state, and WhatsApp order buttons.
  - **Our Work** horizontal carousel plus the **Live from Instagram** framed 3×3 grid preview (or live Instagram Graph API feed when `IG_ACCESS_TOKEN` is connected on the Node server).
  - WhatsApp appointment form with live green chat-bubble preview, date/time validation, and direct call buttons.
  - Embedded Google Map (`-1.9589495, 30.1103091`) and Kigali studio hours.
- **Staff Admin Panel (`/admin`)** *(available when running the Node/Express server)*:
  - Real staff authentication using salted `scrypt` password hashing (`data/auth.json`) or `ADMIN_PASSCODE` / `ADMIN_EMAIL` environment variables, plus signed 24-hour Bearer sessions (`SESSION_SECRET`).
  - Server-persisted JSON store (`data/store.json`) and local image uploads (`public/uploads/{products,gallery,hero}`) with live SSE updates (`/api/events`).

---

## 1. Publishing the Public Website on GitHub Pages (`.github.io`)

A GitHub Actions workflow is already configured in `.github/workflows/deploy.yml`.

1. Push this project to a GitHub repository (`main` branch).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. GitHub automatically builds `dist/` (setting the right `VITE_BASE_PATH` for either `https://<username>.github.io/` or `https://<username>.github.io/<repo-name>/`) and publishes your site live.

*(To build the static bundle locally for a subpath, run `VITE_BASE_PATH=/your-repo-name/ npm run build`.)*

---

## 2. Running Full-Stack Locally (With Staff Admin `/admin`)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Visit `/admin` to create your first-run staff email and password (or set `ADMIN_EMAIL`, `ADMIN_PASSCODE`, and `SESSION_SECRET` in environment secrets).

---

## 3. Live Instagram Grid & Embeds Setup

See [SOCIAL_SETUP.md](./SOCIAL_SETUP.md) for instructions on configuring `IG_ACCESS_TOKEN` (for the live Instagram Graph API grid on the Node server) and optional `META_OEMBED_ACCESS_TOKEN`.
