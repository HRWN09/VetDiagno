# 🐾 VetDiagno - Animal Disease Prediction System

## Project Overview
Machine Learning-Based Prediction of Animal Diseases Using Clinical and Symptom Data

This system enables early, accurate, and data-driven disease prediction for animals (Dogs, Cats, Cows, Horses) based on observable symptoms and clinical features.

## Project Structure
```
vetdiagno/
├── ml_model/           # Machine Learning Model
│   ├── train_model.py  # Model training script
│   ├── predict.py      # Prediction utilities
│   └── model.pkl       # Trained model (generated)
├── backend/            # Flask Backend API
│   ├── app.py          # Main Flask application
│   ├── database.py     # Database models
│   └── requirements.txt
├── frontend/           # Modern Web Interface
│   ├── index.html      # Main page
│   ├── styles.css      # Styling
│   └── script.js       # Frontend logic
├── dataset.csv         # Training data
└── README.md           # This file
```

## Features
- ✅ Multiple animal type support (Dogs, Cats, Cows, Horses, Rabbits, Sheep, Goats, Pigs)
- ✅ 20+ symptom and clinical parameter tracking
- ✅ Real-time disease prediction with confidence scores
- ✅ Modern glassmorphism UI (iOS 26 inspired)
- ✅ Google Sign-In authentication
- ✅ Database storage of predictions
- ✅ High-accuracy ML model

## Setup Instructions

### 1. Install Python Dependencies
```bash
pip install -r backend/requirements.txt
```

### 2. Train the ML Model
```bash
python ml_model/train_model.py
```

### 3. Start Backend Server
```bash
python backend/app.py
```
Or use the convenience script:
```bash
python run_app.py
```

### 4. Access the Application
Open your browser and go to: **http://localhost:5000**

---

## 🔐 Google Sign-In Setup (Required for Real Authentication)

The app uses Google Sign-In for authentication. To enable **real** Google login (instead of demo mode), follow these steps:

### Step 1: Create a Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your Project ID

### Step 2: Enable Google Sign-In
1. Navigate to **APIs & Services** → **OAuth consent screen**
2. Choose **External** user type
3. Fill in the required fields:
   - App name: `VetDiagno`
   - User support email: Your email
   - Developer contact: Your email
4. Add scopes: `email`, `profile`, `openid`
5. Add test users if in testing mode

### Step 3: Create OAuth 2.0 Credentials
1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **Web application**
4. Name: `VetDiagno Web Client`
5. Add **Authorized JavaScript origins**:
   ```
   http://localhost:5000
   http://127.0.0.1:5000
   ```
6. Click **Create** and copy your **Client ID**

### Step 4: Update Your Code
1. Open `frontend/script.js`
2. Find this line near the top:
   ```javascript
   const GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
   ```
3. Replace `YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com` with your actual Client ID

### Step 5: Test
1. Restart the server: `python run_app.py`
2. Open http://localhost:5000
3. Click "Sign in with Google"
4. You should see the real Google sign-in popup!

> ⚠️ **Note**: If you don't configure a real Client ID, the app will run in **Demo Mode** with a fake user account.

---

## Technology Stack
- **Machine Learning**: Scikit-learn, Pandas, NumPy
- **Backend**: Flask, SQLite
- **Frontend**: HTML5, CSS3, JavaScript (Glassmorphism UI)
- **Authentication**: Google Identity Services
- **Database**: SQLite

## Dataset Features
- Animal Type, Breed, Age, Gender, Weight
- Symptoms: Fever, Lethargy, Vomiting, Diarrhea, Coughing, etc.
- Clinical Parameters: Temperature, Heart Rate
- Disease Labels: 20+ different diseases

## Team
Herwin and Group

## License
Academic Project - 2026
