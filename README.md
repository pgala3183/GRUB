# GRUB

**GRUB** is a retro-styled, mobile-first restaurant demo: browse a menu, customize items, build a cart, place orders with totals and tax, and optionally drive the flow by **voice** (transcription + LLM cart actions). A small **Express** API backs menu/cart persistence, voice pipelines, and **order confirmation email** (Nodemailer).

Repository: [github.com/pgala3183/GRUB](https://github.com/pgala3183/GRUB)

---

## Screenshots

### Party details (onboarding)

Collect name, phone, email (for confirmations), and party size before the menu.

![GRUB party details — YOUR TABLE with emblem, guest stepper, and Continue to Menu](docs/screenshots/customer-details.png)

### Voice order

Hold **HOLD** to speak; transcripts and assistant replies appear in card-style panels. On web, the browser must allow the microphone (prefer `http://localhost:…` for a secure context).

![GRUB voice order screen — waveform, You said / Assistant panels, bottom navigation](docs/screenshots/voice-order.png)

### JSON API (local dev)

With the backend running, the root URL lists core routes and a sample `curl` for the voice manager.

![GRUB API index page served from localhost:3001](docs/screenshots/api-landing.png)

### Order confirmation email

After **Place order**, customers can receive an HTML confirmation when SMTP is configured (`backend/.env.example`).

![GRUB styled order confirmation email — header, line items, totals, and receipt id](docs/screenshots/email-confirmation.png)

---

## Features

- **Menu & customization** — Categories, item cards, option groups, notes, live price updates.
- **Cart & checkout** — Quantity steppers, edit/remove, subtotal, tax, **Place order** with receipt id.
- **Order history** — Past placed orders from the API.
- **Voice assistant** — Record audio → transcribe → voice manager returns natural language + structured cart actions (requires backend + Groq configuration).
- **Email** — Optional Nodemailer confirmation using `SMTP_*` variables.

---

## Tech stack

| Area        | Stack |
|------------|--------|
| Mobile / web UI | [Expo](https://expo.dev/) SDK 52, React Native, React Navigation |
| API        | Node.js, Express, `dotenv` |
| Voice      | Groq (configurable models), multer for audio uploads |
| Email      | Nodemailer |

---

## Prerequisites

- **Node.js** 18+ recommended  
- **npm**  
- Backend: **Groq API key** (and optional SMTP credentials for email) — see [Environment](#environment).

---

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: add GROQ_API_KEY and optional SMTP_* for confirmations
npm install
npm start
```

API defaults to **http://localhost:3001** (see terminal output). Open that URL in a browser for the route index.

### 2. Frontend (Expo)

```bash
cd frontend
npm install
npm start
```

Then press **`w`** for web, or scan the QR code for Expo Go on a device.

If the app runs on another host or device, point it at your machine’s API:

```bash
EXPO_PUBLIC_API_URL=http://YOUR_LAN_IP:3001 npm start
```

(`EXPO_PUBLIC_API_URL` should be the base **without** `/api`; the client appends `/api` automatically.)

---

## Environment

Copy `backend/.env.example` to `backend/.env` and fill in:

- **`GROQ_API_KEY`** — Required for voice transcription / manager routes.
- **`SMTP_HOST`**, **`SMTP_FROM`**, and usually **`SMTP_USER`** / **`SMTP_PASS`** — Optional; without them orders still submit but email is skipped.

Never commit `.env` or `backend/data/order_history.json` (gitignored; may contain real customer data locally).

---

## Project layout

```
backend/          Express API, data JSON, voice + email services
frontend/         Expo React Native app (tabs: Menu, Voice, Order, History)
docs/screenshots/ README images only
```

---

## Scripts

| Location   | Command      | Purpose        |
|-----------|---------------|----------------|
| `backend/` | `npm start`  | Run API server |
| `frontend/` | `npm start` | Expo dev server |

---

## License

This project is provided as-is for demonstration. Add a `LICENSE` file if you plan to distribute it formally.
