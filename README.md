# VetDiagno

**Machine-learning disease prediction for animals from symptoms and vital signs.**

Enter an animal's species, breed, age, weight, temperature and symptoms, and
VetDiagno predicts the most likely disease with its top three candidates and
their probabilities. An optional Gemini layer turns a plain-text description
into structured symptoms, explains the result in plain language, and answers
follow-up questions.

![VetDiagno home screen](docs/images/home.png)

> **Academic project.** VetDiagno is a learning project, not a veterinary tool.
> Its predictions are not medical advice. See a vet.

**Built with:** React 19 · TypeScript · Vite · Tailwind CSS · Framer Motion ·
Flask · SQLite · scikit-learn · Gemini API · Google Sign-In

---

## Features

- **Disease prediction:** a soft-voting ensemble (Random Forest, Extra Trees,
  Gradient Boosting) returns the top three diseases with probabilities.
- **Describe it in words:** paste a free-text description and Gemini fills in
  the symptom form (`/api/extract-symptoms`).
- **Plain-language explanation** of a diagnosis, plus a **follow-up chat**
  (`/api/explain`, `/api/chat`).
- **Google Sign-In.** Diagnosis needs a signed-in user. Emails listed in
  `ADMIN_EMAIL` also get prediction history and an admin overview.
- **Rate limiting** on the prediction and AI endpoints (Flask-Limiter), and
  every prediction is stored in SQLite.

## The model

| | |
|---|---|
| Training data | 431 records ([`dataset.csv`](dataset.csv)), 8 species: dog, cat, cow, horse, goat, sheep, pig, rabbit |
| Classes | 28 diseases or disease groups (similar diseases are merged into broader categories so classes aren't too thin) |
| Features | 43: vitals, duration, encoded symptoms and yes/no clinical signs |
| Accuracy | **~70%** on a held-out test split, **~62%** in 2-fold cross-validation on the original (non-augmented) records |

The dataset is small, which limits accuracy: several diseases have only five
records. More real records would help more than further model tuning.
`python ml_model/train_model.py` prints a per-class breakdown.

## Run it locally

You need **Python 3.10+** and **Node.js 18+**.

**1. Configure.** Copy the example env files and fill them in:

```bash
cp backend/.env.example backend/.env.local
cp frontend-react/.env.example frontend-react/.env.local
```

| Variable | Where | Required | What it is |
|---|---|---|---|
| `ADMIN_EMAIL` | backend | yes | Comma-separated emails that get admin access |
| `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` | both | for sign-in | OAuth client ID from Google Cloud Console (authorized origin `http://localhost:3000`) |
| `GEMINI_API_KEY` | backend | no | Turns on the text-extraction, explanation and chat features ([get a key](https://aistudio.google.com/apikey)) |

**2. Start everything.** On Windows double-click **`VetDiagno.bat`**; on macOS or
Linux run `./START.sh`. The launcher installs dependencies, trains the model on
the first run, starts the backend on port 5000 and the frontend on port 3000,
and opens your browser.

<details>
<summary>Or start it by hand</summary>

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt
python ml_model/train_model.py       # writes ml_model/model.pkl

cd backend && python app.py          # API on http://127.0.0.1:5000

# in a second terminal
cd frontend-react && npm install && npm run dev   # UI on http://localhost:3000
```

The backend listens on `127.0.0.1` with debug mode off. Set `FLASK_DEBUG=true`
for development, and never combine it with `FLASK_HOST=0.0.0.0`.

</details>

## API

| Method | Endpoint | What it does |
|---|---|---|
| `POST` | `/api/predict` | Predict a disease from animal details and symptoms |
| `POST` | `/api/auth/google` | Verify a Google ID token, return the user and admin flag |
| `POST` | `/api/extract-symptoms` | Gemini: free text to structured symptoms |
| `POST` | `/api/explain` | Gemini: plain-language explanation of a prediction |
| `POST` | `/api/chat` | Gemini: follow-up questions |
| `GET` | `/api/history` | Recent predictions (the UI shows this page to admins only) |
| `GET` | `/api/stats` | Totals and average confidence |
| `GET` | `/api/admin/overview` | Admin dashboard data |
| `GET` | `/api/health` | Health check |

## Project structure

```
backend/          Flask API (app.py), SQLite layer (database.py)
frontend-react/   React + TypeScript + Vite UI
ml_model/         Training (train_model.py) and inference (predict.py)
dataset.csv       Training data
launcher.py       Starts backend and frontend together (used by VetDiagno.bat / START.sh)
docs/             Design notes and presentation material from the course
```

## Team

Herwin and group, academic project, 2026.
