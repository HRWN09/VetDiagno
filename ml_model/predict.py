"""
Prediction utilities for Animal Disease Prediction System
"""

import pickle
import pandas as pd
import numpy as np
import os

class DiseasePredictor:
    def __init__(self, model_path='model.pkl'):
        """Load trained model and preprocessors"""
        with open(model_path, 'rb') as f:
            model_data = pickle.load(f)
        
        self.model = model_data['model']
        self.scaler = model_data['scaler']
        self.label_encoders = model_data['label_encoders']
        self.disease_encoder = model_data['disease_encoder']
        self.feature_columns = model_data.get('feature_columns', [])
        self.symptom_mapping = model_data.get('symptom_mapping', {})
    
    def preprocess_input(self, input_data):
        """Preprocess input data for prediction"""
        df = pd.DataFrame([input_data])
        processed = {}
        
        # Encode categorical variables
        categorical_cols = ['Animal_Type', 'Breed', 'Gender']
        for col in categorical_cols:
            enc_col = col + '_encoded'
            if col in df.columns and col in self.label_encoders:
                try:
                    processed[enc_col] = self.label_encoders[col].transform(df[col].astype(str))[0]
                except ValueError:
                    # Handle unseen categories - use most common or 0
                    processed[enc_col] = 0
            else:
                processed[enc_col] = 0
        
        # Numeric features
        processed['Age_numeric'] = float(input_data.get('Age', 0))
        processed['Weight_numeric'] = float(input_data.get('Weight', 0))
        processed['Heart_Rate_numeric'] = float(input_data.get('Heart_Rate', 100))
        
        # Temperature
        temp = input_data.get('Body_Temperature', 38.5)
        if isinstance(temp, str):
            temp = float(temp.replace('°C', '').replace('°c', '').strip())
        else:
            temp = float(temp)
        processed['Body_Temperature_numeric'] = temp
        
        # Fever indicator
        animal_type = input_data.get('Animal_Type', '')
        processed['has_fever'] = 0
        fever_thresholds = {
            'Dog': 39.2, 'Cat': 39.0, 'Cow': 39.5, 'Horse': 38.5,
            'Sheep': 40.0, 'Goat': 40.0, 'Pig': 39.5,
            'Rabbit': 40.0, 'Chicken': 41.5, 'Duck': 41.5
        }
        threshold = fever_thresholds.get(animal_type, 39.5)
        if temp > threshold:
            processed['has_fever'] = 1
        
        # Duration
        duration = input_data.get('Duration', '3 days')
        processed['Duration_Days'] = self._extract_days(duration)
        
        # Binary symptoms
        binary_cols = ['Appetite_Loss', 'Vomiting', 'Diarrhea', 'Coughing', 
                       'Labored_Breathing', 'Lameness', 'Skin_Lesions', 
                       'Nasal_Discharge', 'Eye_Discharge']
        
        symptom_count = 0
        for col in binary_cols:
            val = input_data.get(col, 0)
            if isinstance(val, str):
                val = 1 if val.lower() == 'yes' else 0
            processed[col + '_binary'] = val
            symptom_count += val
        
        processed['symptom_count'] = symptom_count
        
        # Symptom one-hot features
        symptoms = [
            input_data.get('Symptom_1', ''),
            input_data.get('Symptom_2', ''),
            input_data.get('Symptom_3', ''),
            input_data.get('Symptom_4', '')
        ]
        
        for symptom in self.symptom_mapping.keys():
            col_name = f'has_{symptom.replace(" ", "_").lower()}'
            processed[col_name] = 1 if any(s.lower() == symptom.lower() for s in symptoms if s) else 0
        
        # Build feature vector in correct order
        feature_vector = []
        for col in self.feature_columns:
            feature_vector.append(processed.get(col, 0))
        
        return pd.DataFrame([feature_vector], columns=self.feature_columns)
    
    def _extract_days(self, duration_str):
        """Extract number of days from duration string"""
        duration_str = str(duration_str).lower()
        try:
            if 'week' in duration_str:
                num = int(''.join(filter(str.isdigit, duration_str.split()[0])))
                return num * 7
            elif 'day' in duration_str:
                num = int(''.join(filter(str.isdigit, duration_str.split()[0])))
                return num
            else:
                return 3
        except (ValueError, IndexError):
            return 3

    def predict(self, input_data):
        """Make prediction on input data"""
        # Preprocess
        X = self.preprocess_input(input_data)
        
        # Scale features
        X_scaled = self.scaler.transform(X)
        
        # Predict
        prediction = self.model.predict(X_scaled)[0]
        probabilities = self.model.predict_proba(X_scaled)[0]
        
        # Get disease name
        disease = self.disease_encoder.inverse_transform([prediction])[0]
        confidence = max(probabilities) * 100
        
        # Get top 3 predictions
        top_3_indices = np.argsort(probabilities)[-3:][::-1]
        top_3_diseases = self.disease_encoder.inverse_transform(top_3_indices)
        top_3_probs = probabilities[top_3_indices] * 100
        
        result = {
            'predicted_disease': disease,
            'confidence': round(confidence, 2),
            'top_predictions': [
                {'disease': d, 'probability': round(p, 2)}
                for d, p in zip(top_3_diseases, top_3_probs)
            ]
        }
        
        return result

if __name__ == "__main__":
    # Example usage
    model_path = os.path.join(os.path.dirname(__file__), 'model.pkl')
    predictor = DiseasePredictor(model_path)
    
    # Sample input
    sample = {
        'Animal_Type': 'Dog',
        'Breed': 'Labrador',
        'Age': 4,
        'Gender': 'Male',
        'Weight': 25.0,
        'Symptom_1': 'Fever',
        'Symptom_2': 'Lethargy',
        'Symptom_3': 'Appetite Loss',
        'Symptom_4': 'Vomiting',
        'Duration': '3 days',
        'Appetite_Loss': 'Yes',
        'Vomiting': 'Yes',
        'Diarrhea': 'No',
        'Coughing': 'No',
        'Labored_Breathing': 'No',
        'Lameness': 'No',
        'Skin_Lesions': 'No',
        'Nasal_Discharge': 'No',
        'Eye_Discharge': 'No',
        'Body_Temperature': 39.5,
        'Heart_Rate': 120
    }
    
    result = predictor.predict(sample)
    print(f"Predicted Disease: {result['predicted_disease']}")
    print(f"Confidence: {result['confidence']}%")
    print("\nTop Predictions:")
    for pred in result['top_predictions']:
        print(f"  - {pred['disease']}: {pred['probability']}%")
