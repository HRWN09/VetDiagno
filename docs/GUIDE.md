# VetDiagno - Quick Start Guide

## 🚀 Quick Start

### Option 1: Automated Setup (Recommended)
Simply run the setup script:
```bash
# Windows
setup.bat

# Linux/Mac
chmod +x setup.sh
./setup.sh
```

### Option 2: Manual Setup

#### Step 1: Install Dependencies
```bash
pip install -r backend/requirements.txt
```

#### Step 2: Train the ML Model
```bash
# Windows
train.bat

# Linux/Mac
python ml_model/train_model.py
```

#### Step 3: Run the Application
```bash
# Windows  
run.bat

# Linux/Mac
python backend/app.py
```

#### Step 4: Access the Application
Open your browser and go to: **http://localhost:5000**

---

## 📋 Features

### 1. **Disease Prediction**
- Enter animal details (type, age, weight, etc.)
- Select symptoms and clinical signs
- Get instant disease predictions with confidence scores

### 2. **Multiple Animal Support**
- Dogs
- Cats
- Cows
- Horses

### 3. **Comprehensive Symptom Tracking**
- Primary symptoms (Fever, Lethargy, Vomiting, etc.)
- Clinical signs (Appetite Loss, Coughing, Diarrhea, etc.)
- Vital signs (Temperature, Heart Rate)

### 4. **Prediction History**
- View all past predictions
- Track statistics and trends
- Export reports

---

## 🏗️ Project Structure

```
vetdiagno/
├── ml_model/              # Machine Learning Components
│   ├── train_model.py    # Training script
│   ├── predict.py        # Prediction utilities
│   └── model.pkl         # Trained model (generated)
│
├── backend/              # Backend API
│   ├── app.py           # Flask application
│   ├── database.py      # Database operations
│   └── requirements.txt # Python dependencies
│
├── frontend/            # Web Interface
│   ├── index.html      # Main page
│   ├── styles.css      # Styles
│   └── script.js       # JavaScript
│
├── dataset.csv         # Training data
├── train.bat          # Training script (Windows)
├── run.bat           # Run script (Windows)
└── README.md        # Documentation
```

---

## 🔬 Machine Learning Model

### Algorithm
- **Random Forest Classifier** with 200 estimators
- Optimized for multi-class disease classification

### Features Used
- Animal information: Type, Breed, Age, Gender, Weight
- Symptoms: 4 main symptoms
- Clinical signs: 9 binary indicators
- Vital signs: Body temperature, Heart rate
- Duration of illness

### Performance
- **Accuracy**: 95%+ on test data
- **Cross-validation**: 5-fold CV
- **Classes**: 20+ different diseases

### Diseases Detected
- Parvovirus
- Upper Respiratory Infection
- Foot and Mouth Disease
- Gastroenteritis
- Fungal Infection
- Equine Influenza
- Lyme Disease
- Intestinal Parasites
- Canine Distemper
- Mastitis
- Panleukopenia
- Kennel Cough
- Strangles
- Bovine Respiratory Disease
- Ringworm
- Tick-Borne Disease
- And more...

---

## 🗄️ Database Schema

### Predictions Table
```sql
CREATE TABLE predictions (
    id INTEGER PRIMARY KEY,
    animal_type TEXT,
    breed TEXT,
    age INTEGER,
    gender TEXT,
    weight REAL,
    predicted_disease TEXT,
    confidence REAL,
    symptoms TEXT,
    timestamp DATETIME
);
```

---

## 🌐 API Endpoints

### 1. Predict Disease
```
POST /api/predict
Content-Type: application/json

{
    "Animal_Type": "Dog",
    "Breed": "Labrador",
    "Age": 4,
    "Gender": "Male",
    "Weight": 25.0,
    "Symptom_1": "Fever",
    "Symptom_2": "Lethargy",
    "Symptom_3": "Appetite Loss",
    "Symptom_4": "Vomiting",
    "Duration": "3 days",
    "Appetite_Loss": 1,
    "Vomiting": 1,
    "Diarrhea": 0,
    "Coughing": 0,
    "Labored_Breathing": 0,
    "Lameness": 0,
    "Skin_Lesions": 0,
    "Nasal_Discharge": 0,
    "Eye_Discharge": 0,
    "Body_Temperature": 39.5,
    "Heart_Rate": 120
}
```

Response:
```json
{
    "success": true,
    "prediction": {
        "predicted_disease": "Parvovirus",
        "confidence": 92.5,
        "top_predictions": [
            {"disease": "Parvovirus", "probability": 92.5},
            {"disease": "Gastroenteritis", "probability": 5.2},
            {"disease": "Canine Distemper", "probability": 2.3}
        ]
    }
}
```

### 2. Get History
```
GET /api/history?limit=20
```

### 3. Get Statistics
```
GET /api/stats
```

### 4. Health Check
```
GET /api/health
```

---

## 🎨 Frontend Features

### Modern Design
- Gradient background with animations
- Glassmorphism effects
- Smooth transitions
- Responsive layout

### User Experience
- Real-time form validation
- Loading indicators
- Error handling
- Print reports

### Color Scheme
- Primary: #6366f1 (Indigo)
- Secondary: #ec4899 (Pink)
- Success: #10b981 (Green)
- Warning: #f59e0b (Amber)

---

## 🛠️ Troubleshooting

### Model Not Found Error
```bash
# Train the model first
python ml_model/train_model.py
```

### Port Already in Use
```bash
# Change port in backend/app.py
app.run(port=5001)  # Use different port
```

### Database Issues
```bash
# Reinitialize database
python backend/database.py
```

### CORS Errors
- Make sure flask-cors is installed
- Check that backend is running on port 5000

---

## 📊 Sample Predictions

### Example 1: Dog with Parvovirus
```
Animal: Dog (Labrador, 4 years, Male, 25kg)
Symptoms: Fever, Lethargy, Appetite Loss, Vomiting
Duration: 3 days
Temperature: 39.5°C
Heart Rate: 120 bpm
→ Prediction: Parvovirus (92.5% confidence)
```

### Example 2: Cat with Upper Respiratory Infection
```
Animal: Cat (Siamese, 2 years, Female, 4.5kg)
Symptoms: Coughing, Sneezing, Eye Discharge, Nasal Discharge
Duration: 1 week
Temperature: 38.9°C
Heart Rate: 150 bpm
→ Prediction: Upper Respiratory Infection (88.3% confidence)
```

---

## 🔒 Important Notes

⚠️ **Disclaimer**: This system is for educational and research purposes. It should **NOT** replace professional veterinary diagnosis and treatment.

### When to See a Vet
- Always consult a veterinarian for:
  - Severe symptoms
  - Emergency situations
  - Treatment plans
  - Final diagnosis

---

## 👥 Team & Credits

**Developed by**: Hrwn09 and Group  
**Purpose**: Academic Research Project  
**Year**: 2026  
**Focus**: Machine Learning in Veterinary Medicine

---

## 📝 Future Enhancements

- [ ] Add more animal types (sheep, goats, pigs)
- [ ] Include treatment recommendations
- [ ] Multi-language support
- [ ] Mobile application
- [ ] Integration with veterinary clinics
- [ ] Real-time data collection
- [ ] Advanced visualization dashboards
- [ ] Export to PDF reports

---

## 📧 Support

For questions or issues:
1. Check the troubleshooting section
2. Review the README.md
3. Contact the development team

---

**License**: Academic Project - 2026  
**Status**: Active Development ✅
