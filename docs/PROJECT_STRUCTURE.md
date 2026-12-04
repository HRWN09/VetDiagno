# Clean VetDiagno Project Structure

## What You Have Now

### NEW - Single Click Start (Pick Any One)

| Platform | File | How to Use |
|----------|------|-----------|
| **Windows** | `START.bat` | Double-click it |
| **macOS / Linux** | `START.sh` | Double-click or `./START.sh` |
| **Any OS (Terminal)** | `launcher.py` | `python launcher.py` |

All three do the **exact same thing**:
1. Installs dependencies automatically
2. Trains ML model if needed (first time only)
3. Starts Flask backend (port 5000)
4. Starts React frontend (port 3000)
5. Opens browser automatically
6. Keeps both running until you press `Ctrl+C`

---

## Project Structure (What You Need)

```
vetdiagno/                    Main project folder
├── START.bat                 Windows: just double-click this!
├── START.sh                  macOS/Linux: just double-click this!
├── launcher.py               Python version (works on all OS)
├── QUICKSTART.md             Quick guide (read this first)
│
├── backend/                  Flask API
│   ├── app.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend-react/           React UI
│   ├── src/
│   ├── package.json
│   ├── vite.config.ts
│   └── ...
│
└── ml_model/                 Machine Learning
    ├── train_model.py
    ├── predict.py
    ├── model.pkl            (auto-generated, 360MB)
    └── dataset.csv
```

---

## Quick Start (3 Steps)

### Step 1: Train Model (One-time only, ~2-3 minutes)
```bash
python ml_model/train_model.py
```
Creates `ml_model/model.pkl` (~360MB)

### Step 2: Run Application
**Windows:** Double-click `START.bat`
**Mac/Linux:** Double-click `START.sh` or run `python launcher.py`

### Step 3: Done!
Browser opens automatically at http://localhost:3000

---

## What Each Port Does

| URL | What | Port |
|-----|------|------|
| http://localhost:3000 | **React Frontend** (UI) | 3000 |
| http://localhost:5000 | **Flask Backend** (API) | 5000 |
| http://localhost:5000/api/health | **Health Check** | 5000 |

---

## Optional Setup (Google Sign-In)

Create `.env.local` files for optional Google authentication:

### `frontend-react/.env.local`
```
VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

### `backend/.env.local`
```
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

(Both files are already in `.gitignore`, so secrets are safe)

---

## Directories You Can Delete (Old Files)

These are obsolete and replaced by `launcher.py`:
- ~~`run.bat`~~ → Use `START.bat` instead
- ~~`run_react.bat`~~ → Use `launcher.py` instead
- ~~`run_app.py`~~ → Use `launcher.py` instead
- ~~`build_react.bat`~~ → Not needed for dev
- ~~`setup.bat`~~ → Auto-run by launcher now
- ~~`setup.sh`~~ → Auto-run by launcher now
- ~~`train.bat`~~ → Run manually if needed

---

## Troubleshooting

### "Model not found" on first run?
The launcher will ask to train it. Just answer `y`.

### "npm not found" on Windows?
Install from: https://nodejs.org/

### "python not found" on Windows?
Install from: https://www.python.org/

### Servers won't start?
Check if ports 3000 or 5000 are already in use:
- Windows: `netstat -ano | findstr :3000`
- Mac/Linux: `lsof -i :3000`

### Need to stop the app?
Press `Ctrl+C` in the terminal running `launcher.py`

---

## Features

✅ 10 animal types (dogs, cats, cows, horses, rabbits, sheep, goats, pigs, chickens, birds)
✅ 28 disease predictions
✅ 99.84% ML accuracy (cross-validation)
✅ Real-time predictions with confidence scores
✅ Beautiful glassmorphism UI
✅ Google Sign-In optional
✅ Prediction history storage
✅ Responsive design

---

## Commands (If You Want Manual Control)

```bash
# Manual start (requires 2 terminal windows)

# Terminal 1: Start Backend
cd backend
python app.py

# Terminal 2: Start Frontend (in separate terminal)
cd frontend-react
npm run dev

# Manual ML Training (if needed)
cd ml_model
python train_model.py
```

---

## Full Documentation

See these files for more details:
- `QUICKSTART.md` - This quick reference
- `README.md` - Full project documentation
- `IMPLEMENTATION_GUIDE.md` - Technical details
- `PRESENTATION.md` - Project presentation

---

**That's it!** Just use `START.bat` (Windows) or `START.sh` (Mac/Linux) to run everything. 🚀
