"""
Animal Disease Prediction Model - Training Script
Trains a machine learning model to predict animal diseases based on clinical symptoms.
Soft-voting ensemble of Random Forest, Extra Trees and Gradient Boosting.
"""

import sys
import os

# Fix Unicode output on Windows console
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # type: ignore[union-attr]
if hasattr(sys.stderr, 'reconfigure'):
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')  # type: ignore[union-attr]

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, VotingClassifier, ExtraTreesClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import classification_report, accuracy_score
from sklearn.utils import resample
import pickle
import warnings
from typing import cast
warnings.filterwarnings('ignore')

class AnimalDiseasePredictor:
    def __init__(self):
        self.model = None
        self.label_encoders = {}
        self.scaler = StandardScaler()
        self.disease_encoder = LabelEncoder()
        self.feature_columns: list = []
        self.symptom_mapping = {}
        
    def load_and_preprocess_data(self, filepath=None):
        """Load and preprocess the dataset"""
        if filepath is None:
            filepath = os.path.join(os.path.dirname(__file__), '..', 'dataset.csv')
            
        print("📊 Loading dataset...")
        df = pd.read_csv(filepath)
        
        print(f"Original dataset shape: {df.shape}")
        print(f"Number of unique diseases: {df['Disease_Prediction'].nunique()}")
        
        # Group similar diseases to reduce class fragmentation
        df = self._consolidate_diseases(df)
        
        print(f"\nAfter disease consolidation:")
        print(f"Number of disease classes: {df['Disease_Prediction'].nunique()}")
        print(f"\nDisease distribution:")
        print(df['Disease_Prediction'].value_counts())
        
        return df
    
    def _consolidate_diseases(self, df):
        """Consolidate similar diseases into broader categories for better classification"""
        disease_mapping = {
            # Viral diseases
            'Parvovirus': 'Canine Parvovirus',
            'Canine Parvovirus': 'Canine Parvovirus',
            'Canine Distemper': 'Canine Distemper',
            'Distemper': 'Canine Distemper',
            
            # Respiratory diseases
            'Upper Respiratory Infection': 'Respiratory Infection',
            'Feline Upper Respiratory Infection': 'Respiratory Infection',
            'Feline Respiratory Infection': 'Respiratory Infection',
            'Feline Respiratory Disease Complex': 'Respiratory Infection',
            'Kennel Cough': 'Respiratory Infection',
            'Canine Cough': 'Respiratory Infection',
            'Bordetella Infection': 'Respiratory Infection',
            'Canine Influenza': 'Respiratory Infection',
            'Canine Flu': 'Respiratory Infection',
            
            # GI diseases
            'Gastroenteritis': 'Gastrointestinal Disease',
            'Pancreatitis': 'Gastrointestinal Disease',
            'Intestinal Parasites': 'Gastrointestinal Disease',
            'Inflammatory Bowel Disease': 'Gastrointestinal Disease',
            
            # Feline viral
            'Panleukopenia': 'Feline Viral Disease',
            'Feline Panleukopenia': 'Feline Viral Disease',
            'Feline Panleukopenia Virus': 'Feline Viral Disease',
            'Feline Herpesvirus': 'Feline Viral Disease',
            'Feline Calicivirus': 'Feline Viral Disease',
            'Feline Viral Rhinotracheitis': 'Feline Viral Disease',
            'Feline Rhinotracheitis': 'Feline Viral Disease',
            'Feline Coronavirus': 'Feline Viral Disease',
            'Feline Infectious Peritonitis': 'Feline Viral Disease',
            'Feline Leukemia': 'Feline Viral Disease',
            'Feline Leukemia Virus': 'Feline Viral Disease',
            'Feline Immunodeficiency Virus': 'Feline Viral Disease',
            
            # Equine diseases
            'Equine Influenza': 'Equine Respiratory Disease',
            'Equine Influenza Virus': 'Equine Respiratory Disease',
            'Equine Rhinopneumonitis': 'Equine Respiratory Disease',
            'Equine Herpesvirus': 'Equine Respiratory Disease',
            'Equine Viral Arteritis': 'Equine Respiratory Disease',
            'Equine Pneumonia': 'Equine Respiratory Disease',
            
            'Equine Arthritis': 'Equine Musculoskeletal',
            'Equine Laminitis': 'Equine Musculoskeletal',
            'Laminitis': 'Equine Musculoskeletal',
            'Equine Osteoarthritis': 'Equine Musculoskeletal',
            'Degenerative Joint Disease': 'Equine Musculoskeletal',
            
            'Equine Infectious Anemia': 'Equine Systemic Disease',
            'Equine Encephalitis': 'Equine Systemic Disease',
            'Equine Encephalomyelitis': 'Equine Systemic Disease',
            'Equine Protozoal Myeloencephalitis': 'Equine Systemic Disease',
            'Equine Metabolic Syndrome': 'Equine Systemic Disease',
            'Equine Leptospirosis': 'Equine Systemic Disease',
            'Equine Piroplasmosis': 'Equine Systemic Disease',
            'West Nile Virus': 'Equine Systemic Disease',
            'Equine West Nile Virus': 'Equine Systemic Disease',
            "Equine Cushing's Disease": 'Equine Systemic Disease',
            'Strangles': 'Equine Systemic Disease',
            
            # Bovine diseases
            'Bovine Respiratory Disease': 'Bovine Respiratory',
            'Bovine Respiratory Disease Complex': 'Bovine Respiratory',
            'Bovine Respiratory Syncytial Virus': 'Bovine Respiratory',
            'Bovine Pneumonia': 'Bovine Respiratory',
            'Bovine Influenza': 'Bovine Respiratory',
            'Bovine Parainfluenza': 'Bovine Respiratory',
            'Bovine Tuberculosis': 'Bovine Respiratory',
            
            'Mastitis': 'Bovine Mastitis',
            
            "Johne's Disease": 'Bovine Systemic',
            "Bovine Johne's Disease": 'Bovine Systemic',
            'Bovine Viral Diarrhea': 'Bovine Systemic',
            'Bovine Leukemia Virus': 'Bovine Systemic',
            'Bovine Coccidiosis': 'Bovine Systemic',
            'Bovine Mastitis': 'Bovine Mastitis',
            
            'Foot and Mouth Disease': 'Foot and Mouth Disease',
            'Foot-and-Mouth Disease': 'Foot and Mouth Disease',
            
            # Bacterial/tick diseases
            'Lyme Disease': 'Tick-Borne Disease',
            'Tick-Borne Disease': 'Tick-Borne Disease',
            'Leptospirosis': 'Bacterial Infection',
            'Canine Leptospirosis': 'Bacterial Infection',
            'Canine Hepatitis': 'Bacterial Infection',
            'Canine Infectious Hepatitis': 'Bacterial Infection',
            
            # Small animal misc
            'Fungal Infection': 'Skin Disease',
            'Ringworm': 'Skin Disease',
            'Allergic Rhinitis': 'Allergic Disease',
            'Feline Asthma': 'Allergic Disease',
            'Feline Chlamydia': 'Bacterial Infection',
            'Feline Chlamydiosis': 'Bacterial Infection',
            'Conjunctivitis': 'Eye Disease',
            'Feline Renal Disease': 'Organ Disease',
            'Hyperthyroidism': 'Organ Disease',
            'Heartworm Disease': 'Parasitic Disease',
            'Canine Heartworm Disease': 'Parasitic Disease',
            'Chronic Bronchitis': 'Respiratory Infection',
            'Arthritis': 'Musculoskeletal Disease',
            
            # Swine diseases
            'Swine Influenza': 'Swine Disease',
            'Swine Flu': 'Swine Disease',
            'Swine Fever': 'Swine Disease',
            'Swine Dysentery': 'Swine Disease',
            'Swine Erysipelas': 'Swine Disease',
            'Porcine Epidemic Diarrhea': 'Swine Disease',
            'Porcine Epidemic Diarrhea Virus': 'Swine Disease',
            'Porcine Respiratory Disease Complex': 'Swine Disease',
            'Porcine Reproductive and Respiratory Syndrome': 'Swine Disease',
            'Porcine Circovirus Disease': 'Swine Disease',
            'Actinobacillus Pleuropneumonia': 'Swine Disease',
            'Actinobacillus Suis': 'Swine Disease',
            'African Swine Fever': 'Swine Disease',
            
            # Sheep/Goat diseases
            'Scrapie': 'Ovine Disease',
            'Scrapie Disease': 'Ovine Disease',
            'Bluetongue': 'Ovine Disease',
            'Bluetongue Virus': 'Ovine Disease',
            'Blue Tongue': 'Ovine Disease',
            'Blue Tongue Disease': 'Ovine Disease',
            'Blue Tongue Virus': 'Ovine Disease',
            'Footrot': 'Ovine Disease',
            'Caseous Lymphadenitis': 'Ovine Disease',
            'Maedi-Visna': 'Ovine Disease',
            'Contagious Ecthyma': 'Ovine Disease',
            'Contagious Abortion': 'Ovine Disease',
            'Chlamydia in Sheep': 'Ovine Disease',
            'Pasteurellosis': 'Bacterial Infection',
            
            'Caprine Arthritis Encephalitis': 'Caprine Disease',
            'Caprine Arthritis Encephalitis Virus': 'Caprine Disease',
            'Caprine Respiratory Disease': 'Caprine Disease',
            'Caprine Pleuropneumonia': 'Caprine Disease',
            'Caprine Viral Arthritis': 'Caprine Disease',
            'Caprine Arthritis': 'Caprine Disease',
            'Goat Pox': 'Caprine Disease',
            'Pneumonia': 'Pneumonia',
            'Coccidiosis': 'Parasitic Disease',
            'Giardiasis': 'Parasitic Disease',
            'Cryptosporidiosis': 'Parasitic Disease',
            'Salmonellosis': 'Bacterial Infection',
            'Gastrointestinal Infection': 'Gastrointestinal Disease',
            
            # Rabbit diseases
            'Snuffles': 'Rabbit Disease',
            'Myxomatosis': 'Rabbit Disease',
            'Rabbit Hemorrhagic Disease': 'Rabbit Disease',
            'Rabbit Viral Hemorrhagic Disease': 'Rabbit Disease',
            'Viral Hemorrhagic Disease': 'Rabbit Disease',
            'Rabbit Syphilis': 'Rabbit Disease',
            'Rabbit Calicivirus': 'Rabbit Disease',
            'Gastrointestinal Stasis': 'Rabbit Disease',
            'Enteritis': 'Rabbit Disease',
            'Respiratory Infection': 'Respiratory Infection',
        }
        
        df['Disease_Prediction'] = df['Disease_Prediction'].map(
            lambda x: disease_mapping.get(x, x)
        )
        
        return df
    
    def augment_data(self, df, target_samples_per_class=50):
        """Augment data to balance classes and increase dataset size"""
        print("\n🔄 Augmenting data...")

        augmented_dfs = []
        disease_counts = df['Disease_Prediction'].value_counts()

        for disease in disease_counts.index:
            disease_df = df[df['Disease_Prediction'] == disease]
            current_count = len(disease_df)

            if current_count < target_samples_per_class:
                # Oversample with slight variations
                samples_needed = target_samples_per_class - current_count

                # Resample with replacement (use different seed per disease for diversity)
                disease_seed = abs(hash(disease)) % (2**31)
                augmented = cast(pd.DataFrame, resample(disease_df,
                                   replace=True,
                                   n_samples=samples_needed,
                                   random_state=disease_seed))

                # Add variations to numeric columns - larger noise for more diversity
                numeric_cols = ['Age', 'Weight', 'Heart_Rate']
                for col in numeric_cols:
                    if col in augmented.columns:
                        noise = np.random.normal(0, 0.10, len(augmented))  # increased to 10%
                        col_values = pd.to_numeric(augmented[col], errors='coerce')
                        augmented = augmented.copy()
                        augmented[col] = (col_values * (1 + noise)).clip(lower=0)

                # Handle Body_Temperature separately (has °C suffix)
                if 'Body_Temperature' in augmented.columns:
                    noise = np.random.normal(0, 0.04, len(augmented))  # increased to 4%
                    temp_values = augmented['Body_Temperature'].astype(str).str.replace('°C', '', regex=False)
                    temp_numeric = pd.to_numeric(temp_values, errors='coerce')
                    new_temps = (temp_numeric * (1 + noise)).clip(35, 45)  # clamp to valid range
                    augmented = augmented.copy()
                    augmented['Body_Temperature'] = new_temps.apply(lambda x: f"{x:.1f}°C" if pd.notna(x) else None)

                # ---- Fix 2: Symptom variation ----
                # Blank secondary symptoms with some probability, mimicking
                # partial presentations seen in real patients.
                augmented = augmented.copy()
                for sym_col, rate in [('Symptom_2', 0.25), ('Symptom_3', 0.15), ('Symptom_4', 0.10)]:
                    if sym_col in augmented.columns:
                        drop_idx = augmented.index[np.random.random(len(augmented)) < rate]
                        augmented.loc[drop_idx, sym_col] = np.nan

                # Flip optional binary clinical signs at ~8% rate
                for flag_col in ['Appetite_Loss', 'Eye_Discharge', 'Nasal_Discharge']:
                    if flag_col in augmented.columns:
                        flip_idx = augmented.index[np.random.random(len(augmented)) < 0.08]
                        augmented.loc[flip_idx, flag_col] = [
                            'No' if str(v).lower() == 'yes' else 'Yes'
                            for v in augmented.loc[flip_idx, flag_col]
                        ]

                augmented_dfs.append(augmented)

            augmented_dfs.append(disease_df)

        df_augmented = pd.concat(augmented_dfs, ignore_index=True)
        print(f"✅ Augmented dataset size: {len(df_augmented)} (from {len(df)})")

        return df_augmented
    
    def feature_engineering(self, df, fit=True):
        """Engineer features from the dataset.

        Args:
            df:  Input DataFrame (raw rows).
            fit: True  — build vocabulary and fit all encoders (training data).
                 False — reuse existing vocab/encoders to transform new data.
        """
        print("\n[*] Engineering features...")

        df_processed = df.copy()

        symptom_cols = ['Symptom_1', 'Symptom_2', 'Symptom_3', 'Symptom_4']

        # ---- Symptom vocabulary ----
        if fit:
            all_symptoms: set = set()
            for col in symptom_cols:
                if col in df_processed.columns:
                    all_symptoms.update(df_processed[col].dropna().unique())
            self.symptom_mapping = {symptom: idx for idx, symptom in enumerate(sorted(all_symptoms))}

        # Create symptom one-hot columns using existing symptom_mapping
        for symptom in self.symptom_mapping.keys():
            col_name = f'has_{symptom.replace(" ", "_").lower()}'
            df_processed[col_name] = 0
            for col in symptom_cols:
                if col in df_processed.columns:
                    try:
                        mask = df_processed[col].str.lower() == symptom.lower()
                        df_processed.loc[mask, col_name] = 1
                    except AttributeError:
                        pass

        # ---- Categorical encoders ----
        categorical_cols = ['Animal_Type', 'Breed', 'Gender']

        for col in categorical_cols:
            if col in df_processed.columns:
                if fit:
                    self.label_encoders[col] = LabelEncoder()
                    df_processed[col + '_encoded'] = self.label_encoders[col].fit_transform(
                        df_processed[col].astype(str)
                    )
                else:
                    # Unseen categories → fallback to first known class
                    enc = self.label_encoders[col]
                    known = set(enc.classes_)
                    safe = df_processed[col].astype(str).apply(
                        lambda x, k=known, fb=enc.classes_[0]: x if x in k else fb
                    )
                    df_processed[col + '_encoded'] = enc.transform(safe)

        # ---- Duration ----
        if 'Duration' in df_processed.columns:
            df_processed['Duration_Days'] = df_processed['Duration'].apply(self._extract_days)

        # ---- Binary Yes/No flags ----
        binary_cols = ['Appetite_Loss', 'Vomiting', 'Diarrhea', 'Coughing',
                       'Labored_Breathing', 'Lameness', 'Skin_Lesions',
                       'Nasal_Discharge', 'Eye_Discharge']

        for col in binary_cols:
            if col in df_processed.columns:
                df_processed[col + '_binary'] = df_processed[col].apply(
                    lambda x: 1 if str(x).lower() == 'yes' else 0
                )

        # ---- Body temperature ----
        if 'Body_Temperature' in df_processed.columns:
            df_processed['Body_Temperature_numeric'] = df_processed['Body_Temperature'].apply(
                lambda x: float(str(x).replace('°C', '').strip()) if pd.notna(x) else 38.5
            )
            df_processed['has_fever'] = 0
            fever_thresholds = {
                'Dog': 39.2, 'Cat': 39.0, 'Cow': 39.5, 'Horse': 38.5,
                'Sheep': 40.0, 'Goat': 40.0, 'Pig': 39.5,
                'Rabbit': 40.0, 'Chicken': 41.5, 'Duck': 41.5
            }
            for animal, threshold in fever_thresholds.items():
                df_processed.loc[
                    (df_processed['Animal_Type'] == animal) &
                    (df_processed['Body_Temperature_numeric'] > threshold), 'has_fever'
                ] = 1

        # ---- Symptom count ----
        df_processed['symptom_count'] = (
            df_processed.get('Appetite_Loss_binary', 0) +
            df_processed.get('Vomiting_binary', 0) +
            df_processed.get('Diarrhea_binary', 0) +
            df_processed.get('Coughing_binary', 0) +
            df_processed.get('Labored_Breathing_binary', 0) +
            df_processed.get('Lameness_binary', 0) +
            df_processed.get('Skin_Lesions_binary', 0) +
            df_processed.get('Nasal_Discharge_binary', 0) +
            df_processed.get('Eye_Discharge_binary', 0)
        )

        # ---- Numeric vitals ----
        for col in ['Age', 'Weight', 'Heart_Rate']:
            if col in df_processed.columns:
                df_processed[col + '_numeric'] = pd.to_numeric(
                    df_processed[col], errors='coerce'
                ).fillna(df_processed[col].median() if df_processed[col].dtype != object else 0)

        # ---- Target encoding (always transform; pipeline pre-fits disease_encoder) ----
        df_processed['Disease_Encoded'] = self.disease_encoder.transform(
            df_processed['Disease_Prediction']
        )

        # ---- Feature column list ----
        if fit:
            feature_cols = []
            for col in categorical_cols:
                if col + '_encoded' in df_processed.columns:
                    feature_cols.append(col + '_encoded')
            for col in ['Age_numeric', 'Weight_numeric', 'Heart_Rate_numeric',
                        'Body_Temperature_numeric', 'Duration_Days', 'symptom_count', 'has_fever']:
                if col in df_processed.columns:
                    feature_cols.append(col)
            for col in binary_cols:
                if col + '_binary' in df_processed.columns:
                    feature_cols.append(col + '_binary')
            for symptom in self.symptom_mapping.keys():
                col_name = f'has_{symptom.replace(" ", "_").lower()}'
                # "Fever" maps to has_fever, which is already added above as a
                # vitals feature; skip duplicates (newer scikit-learn rejects them).
                if col_name in df_processed.columns and col_name not in feature_cols:
                    feature_cols.append(col_name)
            self.feature_columns = feature_cols

        print(f"[OK] Feature engineering complete. {len(self.feature_columns)} features.")

        return df_processed, self.feature_columns
    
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

    def train(self, X_train, y_train):
        """Train the disease prediction model with ensemble approach"""
        print("\n🤖 Training machine learning model...")

        # Scale features
        X_train_scaled = self.scaler.fit_transform(X_train)

        # Create ensemble of 3 models for maximum accuracy
        rf = RandomForestClassifier(
            n_estimators=500,
            max_depth=15,           # Regularised: prevent memorisation
            min_samples_split=2,
            min_samples_leaf=2,     # Require >=2 samples per leaf
            max_features='sqrt',
            random_state=42,
            n_jobs=-1,
            class_weight='balanced'
        )

        et = ExtraTreesClassifier(
            n_estimators=500,
            max_depth=15,           # Regularised: prevent memorisation
            min_samples_split=2,
            min_samples_leaf=2,     # Require >=2 samples per leaf
            max_features='sqrt',
            random_state=123,
            n_jobs=-1,
            class_weight='balanced'
        )

        gb = GradientBoostingClassifier(
            n_estimators=300,
            max_depth=8,            # Slightly tighter for better generalisation
            learning_rate=0.05,     # Lower learning rate for better generalization
            min_samples_split=2,
            subsample=0.8,          # Random subsampling per tree
            random_state=42
        )

        # 3-model soft voting ensemble
        self.model = VotingClassifier(
            estimators=[
                ('rf', rf),
                ('et', et),
                ('gb', gb)
            ],
            voting='soft',
            weights=[3, 2, 1]  # RF & ET weighted higher, GB lower
        )

        # Train model
        self.model.fit(X_train_scaled, y_train)

        # Stratified cross-validation score
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        cv_scores = cross_val_score(self.model, X_train_scaled, y_train, cv=skf, scoring='accuracy', n_jobs=-1)
        print(f"✅ Cross-validation accuracy: {cv_scores.mean()*100:.2f}% (+/- {cv_scores.std()*100:.2f}%)")

        print("✅ Model training complete!")
        
    def evaluate_model(self, X_test, y_test):
        """Evaluate model performance with per-disease accuracy"""
        print("\n📈 Evaluating model performance...")

        if self.model is None:
            raise RuntimeError("Model not trained. Call train() first.")

        X_test_scaled = self.scaler.transform(X_test)
        y_pred = self.model.predict(X_test_scaled)

        # Overall accuracy
        accuracy = accuracy_score(y_test, y_pred)
        print(f"\n🎯 Test Accuracy: {accuracy * 100:.2f}%")

        # Detailed classification report — only classes present in test set
        disease_names = self.disease_encoder.classes_
        present_labels = np.unique(y_test)
        present_names  = disease_names[present_labels]
        print("\n[i] Classification Report:")
        print(classification_report(y_test, y_pred, labels=present_labels,
                                    target_names=present_names, zero_division=0))

        # Per-disease accuracy breakdown
        print("\n[i] Per-Disease Accuracy:")
        from sklearn.metrics import confusion_matrix
        cm = confusion_matrix(y_test, y_pred, labels=present_labels)
        per_class_acc = cm.diagonal() / cm.sum(axis=1)
        disease_acc_pairs = sorted(zip(present_names, per_class_acc), key=lambda x: x[1])

        low_count = 0
        for disease, acc in disease_acc_pairs:
            indicator = "✅" if acc >= 0.98 else ("⚠️" if acc >= 0.90 else "❌")
            print(f"  {indicator} {disease}: {acc * 100:.1f}%")
            if acc < 0.90:
                low_count += 1

        if low_count == 0:
            print("\n✨ All diseases at 90%+ accuracy!")
        else:
            print(f"\n⚠️  {low_count} disease(s) below 90% — consider more data augmentation")

        return accuracy
    
    def save_model(self, filepath='model.pkl'):
        """Save trained model and preprocessors"""
        print(f"\n💾 Saving model to {filepath}...")
        
        model_data = {
            'model': self.model,
            'scaler': self.scaler,
            'label_encoders': self.label_encoders,
            'disease_encoder': self.disease_encoder,
            'feature_columns': self.feature_columns,
            'symptom_mapping': self.symptom_mapping
        }
        
        with open(filepath, 'wb') as f:
            pickle.dump(model_data, f)
        
        print("✅ Model saved successfully!")
    
    def train_pipeline(self):
        """Complete training pipeline.

        Key design: split raw data BEFORE augmentation so the test set contains
        only real unaugmented samples → honest accuracy measurement.
        """
        # ---- 1. Load raw data ----
        df = self.load_and_preprocess_data()

        # Pre-fit disease encoder on ALL known diseases before the split
        # so both folds share identical class indices.
        self.disease_encoder.fit(df['Disease_Prediction'])

        # ---- 2. Honest split: real rows only ----
        # Classes with only 1 sample cannot be stratified — keep them in train
        disease_counts_all = df['Disease_Prediction'].value_counts()
        tiny_mask = df['Disease_Prediction'].map(disease_counts_all) < 2
        df_tiny      = df[tiny_mask]        # always goes to training
        df_splittable = df[~tiny_mask]      # can be stratified

        if len(df_tiny) > 0:
            print(f"\n[i] {len(df_tiny)} row(s) from singleton classes kept in train-only")

        df_train_common, df_test_raw = train_test_split(
            df_splittable, test_size=0.2, random_state=42,
            stratify=df_splittable['Disease_Prediction']
        )
        df_train_raw = pd.concat([df_train_common, df_tiny], ignore_index=True)
        print(f"[*] Honest split -> Train: {len(df_train_raw)} real rows | Test: {len(df_test_raw)} real rows")

        # ---- 3. Augment ONLY the training portion ----
        df_train_aug = self.augment_data(df_train_raw, target_samples_per_class=200)

        # ---- 4. Feature engineering (fit on augmented train) ----
        df_train_proc, feature_cols = self.feature_engineering(df_train_aug, fit=True)

        # ---- 5. Transform test with the SAME fitted encoders ----
        df_test_proc, _ = self.feature_engineering(df_test_raw, fit=False)

        # ---- 6. Build matrices ----
        X_train = df_train_proc[feature_cols].fillna(0)
        y_train = df_train_proc['Disease_Encoded']
        X_test  = df_test_proc[feature_cols].fillna(0)
        y_test  = df_test_proc['Disease_Encoded']

        print(f"\n[i] Training set (augmented): {X_train.shape}")
        print(f"[i] Test set (real samples):  {X_test.shape}")
        print(f"[i] Number of classes: {len(np.unique(y_train))}")

        # ---- 7. Train ----
        self.train(X_train, y_train)

        # ---- 8. Evaluate on REAL held-out samples ----
        accuracy = self.evaluate_model(X_test, y_test)

        # ---- 9. Honest CV on raw (pre-augmentation) training data ----
        # This gives the most realistic generalisation estimate.
        df_real_proc, _ = self.feature_engineering(df_train_raw, fit=False)
        X_real = df_real_proc[feature_cols].fillna(0)
        y_real = df_real_proc['Disease_Encoded']
        X_real_scaled = self.scaler.transform(X_real)

        # Use n_splits ≤ smallest class count (requires ≥1 sample per fold)
        min_class = int(pd.Series(y_real).value_counts().min())
        n_cv_splits = min(5, max(2, min_class))
        skf_honest = StratifiedKFold(n_splits=n_cv_splits, shuffle=True, random_state=42)
        honest_scores = cross_val_score(
            self.model, X_real_scaled, y_real, cv=skf_honest, scoring='accuracy', n_jobs=-1
        )
        print(f"\n[CV] Honest {n_cv_splits}-fold CV on real data: {honest_scores.mean()*100:.1f}% "
              f"+/- {honest_scores.std()*100:.1f}%")
        print("     (This is the real generalisation number — lower than augmented CV is expected)")

        # ---- 10. Save ----
        model_path = os.path.join(os.path.dirname(__file__), 'model.pkl')
        self.save_model(model_path)

        return accuracy

if __name__ == "__main__":
    print("=" * 60)
    print("🐾 ANIMAL DISEASE PREDICTION MODEL - TRAINING")
    print("=" * 60)
    
    # Initialize and train
    predictor = AnimalDiseasePredictor()
    accuracy = predictor.train_pipeline()
    
    print("\n" + "=" * 60)
    print(f"✨ Training Complete! Final Accuracy: {accuracy * 100:.2f}%")
    print("=" * 60)
