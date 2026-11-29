# VoiceSaathi AI

A voice-first bookkeeping app for Indian kirana (small shop) owners: speak a sale, expense, stock update
or udhaar (credit) entry in Hindi, Hinglish or English, and the app understands it, saves it, and speaks
a short reply back.

## Run it

```
git clone <this repo>
cd voicesaathii
docker compose up --build
```

Open **http://localhost:3000**. No API keys, no `.env` file, and no internet access is needed after the
build finishes — everything (Python packages, the trained intent model, demo data) is baked in or
generated at build/startup time.

**Demo login:** phone `9999999999`, PIN `1234` (the dashboard logs you in automatically in demo mode).

## 2-minute demo script

Every step uses the quick-command chips above the input box: tap a chip, check the text, press
Enter. Replies appear at the bottom and are read aloud (Settings → "Read replies aloud").

1. **Bill** — tap `Sell 2 kg rice`, then `Sell 2 packets Maggi`. Two lines appear with prices from the
   catalog. Tap **Cash**: the bill is saved, stock drops, and the total is read aloud.
2. **Credit** — tap `Give Ramesh ₹300 udhaar`, then `Ramesh paid ₹200`. Open **Khata**: Ramesh's balance
   moved by +300 and −200.
3. **Confirmation** — tap `Paid ₹500 for electricity`. The app is not sure enough to save money on its
   own, so a sheet asks you to confirm first.
4. **Stock** — tap `Add 10 kg rice stock`, then `Check sugar stock` (spoken answer), then
   `Show low-stock items` (opens Stock, lowest first).
5. **Reports** — tap `Today's total sales` for a spoken summary, then open **Reports** and switch
   Today / Week / Month.
6. **Undo** — tap **Undo** on any saved reply, or press Ctrl/Cmd+Z.

**Demo** (sidebar, or **More** on a phone) has more sample commands and a "Reset demo data" button.

## More commands to try

Type or dictate (with your keyboard's own dictation — the app never records audio) any of these:

| 1 | `2 kilo cheeni 90 rupaye mein becha` | Sale: cheeni, 2 kg, ₹90, cash |
| 2 | `Ramesh ko 500 rupaye udhaar diye` | Udhaar given to Ramesh, ₹500 |
| 3 | `Ramesh ne 200 rupaye wapas diye` | Udhaar received from Ramesh, ₹200 |
| 4 | `bijli ka bill 1200 rupaye bhara` | Expense: electricity, ₹1200 |
| 5 | `10 packet maggi stock mein aaye` | Stock: +10 packets maggi |
| 6 | `aaj kitna kamaya` | Today's profit summary, spoken |
| 7 | `Ramesh ka kitna baaki hai` | Ramesh's outstanding balance |
| 8 | `cheeni kitni bachi hai` | Current cheeni stock |
| 9 | `Suresh ko 3 kilo aata udhaar pe diya 120 rupaye` | Sale on credit, raises Suresh's balance |
| 10 | `sold 5 eggs for 35 rupees` | Sale: anda/eggs, 5 pcs, ₹35 |
| 11 | `dukaan ka kiraya paanch hazaar diya` | Expense: rent, ₹5000 |
| 12 | `Priya se dedh sau mile` | Udhaar received from Priya, ₹150 |

## Architecture

- **FastAPI + Uvicorn** on port 3000 serves the API, the web dashboard, and `/docs`.
- **PostgreSQL** (plain SQL via `psycopg`, no ORM) stores shops, users, products, customers, sales,
  expenses, udhaar entries and a voice-command log.
- **The NLP pipeline** (`backend/app/nlp/`) normalizes Hindi/Hinglish/English text, including number
  words ("paanch sau" → 500) and Devanagari, classifies intent with a scikit-learn TF-IDF +
  LogisticRegression model trained at Docker build time, and extracts entities (amount, item, qty,
  customer, payment mode) with rule-based parsing plus `rapidfuzz` fuzzy matching against the shop's
  own products/customers.
- **The executor** (`backend/app/services/executor.py`) turns a parsed command into one database
  transaction (sale, expense, stock change or udhaar entry), and can undo the most recent one.
- **The web app** (`frontend/`, React + Vite) is built by Docker and served by FastAPI at `/`. Replies
  are spoken with the browser's built-in speech voices, so nothing leaves the device.

### API

All JSON, under `/api` (health is at `/health`). Errors are always `{"error": "<code>", "message": "..."}`.

- `POST /api/auth/register`, `/api/auth/login`, `/api/auth/demo`
- `POST /api/voice/command`, `/api/voice/confirm`, `/api/voice/undo`, `GET /api/voice/history`
- `GET /api/dashboard/summary`
- `GET/POST /api/sales`, `DELETE /api/sales/{id}`
- `GET/POST /api/expenses`, `DELETE /api/expenses/{id}`
- `GET/POST /api/products`, `PATCH /api/products/{id}`, `POST /api/products/{id}/stock`
- `GET/POST /api/customers`, `GET /api/customers/{id}/ledger`
- `POST /api/udhaar`
- `GET /api/reports/daily`

## How the AI works without any external service

The intent classifier and every entity rule are trained and run entirely inside this repo: a
TF-IDF(word 1-2gram + char_wb 2-5gram) + `LogisticRegression` model trained on `backend/app/nlp/examples.jsonl`
(480 labelled Hindi/Hinglish/English phrases) during `docker build`, with no calls to OpenAI, Google,
or any other hosted AI API. Entity extraction (amounts, quantities, items, customers, payment mode) is
rule-based with `rapidfuzz` for matching spoken names against the shop's real products and customers.

## Running tests

The backend tests **drop every table** before they run, so never point them at the compose
database. Run them against a throwaway Postgres instead:

```
docker compose build app
docker network create vs-test
docker run -d --rm --name vs-test-db --network vs-test \
  -e POSTGRES_USER=t -e POSTGRES_PASSWORD=t -e POSTGRES_DB=t postgres:16
docker run --rm --network vs-test -e DATABASE_URL=postgresql://t:t@vs-test-db:5432/t \
  voicesaathii-app python -m pytest -q
docker rm -f vs-test-db && docker network rm vs-test
```

Frontend: `cd frontend && npm ci && npm test && npm run build`.

## Project structure

See `backend/app/` for routers, NLP pipeline, services and schema; `backend/tests/` for the test suite;
`frontend/` is a separate React + Vite app owned by another contributor (see `AGENTS.md`).

## Team roles

- Backend (FastAPI, Postgres, voice pipeline, Docker) — this repo's `backend/`.
- Frontend (React + Vite web app) — `frontend/`.
