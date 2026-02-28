import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import joblib
import shap
import os

# Create models directory if it doesn't exist
os.makedirs('models', exist_ok=True)

print("Loading dataset...")
# Load the dataset
# Adjusted path to go up one directory since script is in backend/ and data is in project root
df = pd.read_csv('../diabetes_dataset.csv')

print(f"Dataset shape: {df.shape}")
print("Preprocessing features...")

# Copy dataframe to keep original intact if needed
processed_df = df.copy()

# Handle categorical variables
le_gender = LabelEncoder()
# 0: Female, 1: Male, 2: Other
processed_df['gender'] = le_gender.fit_transform(processed_df['gender'])

# Handle smoking history as ordinal/categorical
# Categories: No Info, never, former, current, not current, ever
le_smoking = LabelEncoder()
processed_df['smoking_history'] = le_smoking.fit_transform(processed_df['smoking_history'])

# Define features and target
X = processed_df.drop('diabetes', axis=1)
y = processed_df['diabetes']

# Split data (80/20)
print("Splitting dataset...")
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

print("Training Random Forest Classifier...")
# Initialize and train model
# Using class_weight='balanced' because diabetes datasets are often imbalanced
model = RandomForestClassifier(n_estimators=100, random_state=42, class_weight='balanced', n_jobs=-1)
model.fit(X_train, y_train)

print("Evaluating model...")
# Evaluate model
y_pred = model.predict(X_test)
print("\nClassification Report:")
print(classification_report(y_test, y_pred))
print(f"Accuracy: {accuracy_score(y_test, y_pred):.4f}")

print("\nGenerating SHAP explainer...")
# Create SHAP TreeExplainer
# We take a sample of background data to keep the explainer size reasonable if needed
# but TreeExplainer can handle the full training set without issue for RFC
explainer = shap.TreeExplainer(model)

print("\nSaving artifacts...")
# Save the model
joblib.dump(model, 'models/diabetes_rf_model.joblib')

# Save the encoders for inference preprocessing
joblib.dump(le_gender, 'models/le_gender.joblib')
joblib.dump(le_smoking, 'models/le_smoking.joblib')

# Save the SHAP explainer
# We can just save the explainer object with joblib for TreeExplainer
joblib.dump(explainer, 'models/shap_explainer.joblib')

# Save feature names for reference later
feature_names = X.columns.tolist()
joblib.dump(feature_names, 'models/feature_names.joblib')

print("Training complete! Model and artifacts saved to backend/models/")
