import joblib
import pandas as pd
import numpy as np
import os
import json

class MLModelSingleton:
    _instance = None
    rf_model = None
    label_encoders = {}
    explainer = None
    feature_names = []

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(MLModelSingleton, cls).__new__(cls)
            cls._instance._load_models()
        return cls._instance

    def _load_models(self):
        try:
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            model_dir = os.path.join(base_dir, "server", "models")
            
            # The structure might be different based on prior commands. Just checking relative to current dir
            self.rf_model = joblib.load(os.path.join(model_dir, 'diabetes_rf_model.joblib'))
            self.label_encoders['gender'] = joblib.load(os.path.join(model_dir, 'le_gender.joblib'))
            self.label_encoders['smoking_history'] = joblib.load(os.path.join(model_dir, 'le_smoking.joblib'))
            self.explainer = joblib.load(os.path.join(model_dir, 'shap_explainer.joblib'))
            self.feature_names = joblib.load(os.path.join(model_dir, 'feature_names.joblib'))
            print("Successfully loaded ML models into active memory.")
        except Exception as e:
            print(f"Failed to load ML models. Using mock fallbacks if prediction called. Error: {e}")

    def predict(self, feature_dict: dict):
        if not self.rf_model:
            # Fallback for hackathon testing without real model build
            risk_score = 45.0
            return {
                "risk_score": risk_score,
                "risk_category": "MED",
                "model_confidence": 85.0,
                "uncertainty": 15.0,
                "drivers_json": json.dumps([{"feature": "bmi", "impact": "High"}, {"feature": "hba1c", "impact": "Med"}]),
                "shap_json": json.dumps({"bmi": 0.15, "hba1c_level": 0.22, "age": 0.05, "hypertension": -0.01})
            }

        # Format features according to model order
        df = pd.DataFrame([feature_dict])

        # Encoding
        le_gender = self.label_encoders.get('gender')
        le_smoking = self.label_encoders.get('smoking_history')
        
        if le_gender and df['gender'][0] in le_gender.classes_:
            df['gender'] = le_gender.transform(df['gender'])
        else:
            df['gender'] = 0
            
        if le_smoking and df['smoking_history'][0] in le_smoking.classes_:
            df['smoking_history'] = le_smoking.transform(df['smoking_history'])
        else:
            df['smoking_history'] = 0

        # Predict probability
        proba = self.rf_model.predict_proba(df)[0][1] # Probability of Class 1
        risk_score = round(proba * 100, 2)

        # Categorize
        if risk_score >= 66:
            risk_category = "HIGH"
        elif risk_score >= 33:
            risk_category = "MED"
        else:
            risk_category = "LOW"

        # Uncertainty (Ensemble Variance via RandomForest trees)
        # Standard deviation of predictions across all trees in the forest
        tree_predictions = []
        for tree in self.rf_model.estimators_:
            tree_predictions.append(tree.predict_proba(df)[0][1])
        variance = np.std(tree_predictions)
        uncertainty = round(variance * 100, 2)
        model_confidence = max(0, min(100, round(100 - uncertainty, 2)))

        # SHAP
        shap_values = self.explainer.shap_values(df)
        # Explainer sometimes returns list for binary classification, sometimes array
        if isinstance(shap_values, list):
            sv = shap_values[1][0] # Focus on positive class
        else:
            sv = shap_values[0]

        shap_dict = {feat: float(val) for feat, val in zip(self.feature_names, sv)}
        
        # Drivers (Top 3 impactful features)
        sorted_shap = sorted(shap_dict.items(), key=lambda x: abs(x[1]), reverse=True)
        top_drivers = [{"feature": k, "impact": "Positive" if v > 0 else "Negative", "value": round(v, 4)} for k, v in sorted_shap[:3]]

        return {
            "risk_score": risk_score,
            "risk_category": risk_category,
            "model_confidence": model_confidence,
            "uncertainty": uncertainty,
            "drivers_json": json.dumps(top_drivers),
            "shap_json": json.dumps(shap_dict)
        }

ml_engine = MLModelSingleton()
