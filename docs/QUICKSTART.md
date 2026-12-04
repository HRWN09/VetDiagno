# 🐾 VetDiagno - Quick Start Guide

## ⚡ Fastest Way to Run

### Windows
**Double-click:** `START.bat`

### macOS / Linux
```bash
chmod +x START.sh
./START.sh
```

### Any OS (Terminal)
```bash
python launcher.py
```

---

## What the Launcher Does

✅ Checks if ML model exists (trains if needed)
✅ Installs backend Python dependencies
✅ Installs frontend Node dependencies
✅ Starts Flask backend (port 5000)
✅ Starts React frontend (port 3000)
✅ Opens browser automatically
✅ Shows live status & keeps both servers running

Press `Ctrl+C` to stop both servers gracefully.

---

## File Organization

### 📁 Main Application Files (KEEP)
```
vetdiagno/
├── launcher.py              ← NEW: Main launcher (all-in-one)
├── START.bat                ← NEW: Windows shortcut
├── START.sh                 ← NEW: macOS/Linux shortcut
│
├── backend/                 ← Flask API
│   ├── app.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend-react/          ← React UI
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
└── ml_model/                ← Machine Learning
    ├── train_model.py
    ├── predict.py
    ├── model.pkl           (generated, ~360MB)
    └── dataset.csv
```

### 📁 Legacy Files (Can Remove)
These are outdated and replaced by `launcher.py`:
- `run.bat` ❌ (use `START.bat` instead)
- `run_react.bat` ❌ (use `launcher.py` instead)
- `run_app.py` ❌ (use `launcher.py` instead)
- `build_react.bat` ❌ (not needed for dev)
- `setup.bat` ❌ (auto-setup now handled by launcher)
- `setup.sh` ❌ (auto-setup now handled by launcher)
- `train.bat` ❌ (run manually: `python ml_model/train_model.py`)

### 📋 Documentation (KEEP)
- `README.md` - Full documentation
- `IMPLEMENTATION_GUIDE.md` - Technical details
- `PRESENTATION.md` - Project presentation
- `GUIDE.md` - Feature guide

---

## First Time Setup

### 1️⃣ Train ML Model (One-time only)
```bash
python ml_model/train_model.py
```
This creates `ml_model/model.pkl` (~360MB). Takes ~2-3 minutes.

### 2️⃣ Run the App
```bash
python launcher.py
```
Or click `START.bat` on Windows.

That's it! The launcher handles all dependencies and opens your browser automatically.

---

## Environment Variables (Optional)

Create `.env.local` files for secrets (already in `.gitignore`):

### `frontend-react/.env.local`
```
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```

### `backend/.env.local`
```
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```

---

## URLs When Running

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| Health Check | http://localhost:5000/api/health |

---

## Troubleshooting

### "Model not found" Error
```bash
python ml_model/train_model.py
```

### "npm not found" on Windows
Install Node.js from https://nodejs.org/

### "Python not found" on Windows
Install Python from https://www.python.org/

### Port already in use
Change port in `vite.config.ts` (frontend) or `backend/app.py` (backend)

---

## Next Steps

See `README.md` for full documentation and features.
