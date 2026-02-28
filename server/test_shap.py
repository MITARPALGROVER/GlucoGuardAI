import joblib
import pandas as pd
import numpy as np
import warnings
import sys

warnings.filterwarnings('ignore')

with open('test_shap.txt', 'w') as f:
    sys.stdout = f
    print("Loading models...")
    rf_model = joblib.load('models/diabetes_rf_model.joblib')
    explainer = joblib.load('models/shap_explainer.joblib')
    feature_names = joblib.load('models/feature_names.joblib')

    # Dummy data for patient P-3120
    data = {
        'gender': [1],
        'age': [52.0],
        'hypertension': [1],
        'heart_disease': [0],
        'smoking_history': [1],
        'bmi': [28.5],
        'HbA1c_level': [6.2],
        'blood_glucose_level': [115.0]
    }
    df = pd.DataFrame(data, columns=feature_names)

    print("Running SHAP explainer...")
    shap_values = explainer.shap_values(df)

    print("Type of shap_values:", type(shap_values))
    if isinstance(shap_values, list):
        print("List length:", len(shap_values))
        print("Shape of element 0:", np.array(shap_values[0]).shape)
        print("Shape of element 1:", np.array(shap_values[1]).shape)
    elif hasattr(shap_values, 'shape'):
        print("Shape of shap_values:", shap_values.shape)
    elif hasattr(shap_values, 'values'):
        print("Shape of shap_values.values:", shap_values.values.shape)
    else:
        print(shap_values)
