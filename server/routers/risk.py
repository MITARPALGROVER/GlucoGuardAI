from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models
import schemas
from database import get_db
from routers.auth import get_current_user
from ml_inference import ml_engine
import json

router = APIRouter(prefix="/patients", tags=["risk"])

@router.post("/predict")
def predict_risk(feature_dict: dict, current_user: models.User = Depends(get_current_user)):
    """
    Stand-alone endpoint returning risk score/shap without writing to the database.
    Used for live simulator sliders or preliminary checks.
    """
    res = ml_engine.predict(feature_dict)
    return res

@router.post("/{id}/simulate")
def simulate_risk(id: str, payload: schemas.SimulateRequest, db: Session = Depends(get_db)):
    # Very similar to predict but allows testing specific counterfactual payloads
    feature_dict = payload.dict()
    res = ml_engine.predict(feature_dict)
    
    # Generate 5 year mathematical projection based on risk score (monotonic scale up)
    base_risk = res["risk_score"]
    projection = [
        {"year": "Yr 1", "risk": round(base_risk * 1.05, 1)},
        {"year": "Yr 2", "risk": round(base_risk * 1.12, 1)},
        {"year": "Yr 3", "risk": round(base_risk * 1.25, 1)},
        {"year": "Yr 4", "risk": min(100.0, round(base_risk * 1.40, 1))},
        {"year": "Yr 5", "risk": min(100.0, round(base_risk * 1.60, 1))}
    ]
    
    res["projection"] = projection
    return res

@router.post("/{id}/assessments/run", response_model=schemas.RiskAssessmentResponse)
def run_and_save_assessment(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    patient = db.query(models.Patient).filter(models.Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    latest_lab = db.query(models.Lab).filter(models.Lab.patient_id == id).order_by(models.Lab.recorded_at.desc()).first()
    if not latest_lab:
        raise HTTPException(status_code=400, detail="Cannot run assessment without lab baselines.")
        
    feature_dict = {
        "gender": "Male" if patient.gender == "M" else "Female",
        "age": patient.age,
        "hypertension": patient.hypertension,
        "heart_disease": patient.heart_disease,
        "smoking_history": patient.smoking_history,
        "bmi": latest_lab.bmi,
        "HbA1c_level": latest_lab.hba1c_level,
        "blood_glucose_level": latest_lab.blood_glucose_level
    }
    
    res = ml_engine.predict(feature_dict)
    
    assessment = models.RiskAssessment(
        patient_id=id,
        labs_id=latest_lab.id,
        risk_score=res["risk_score"],
        risk_category=res["risk_category"],
        model_confidence=res["model_confidence"],
        uncertainty=res["uncertainty"],
        drivers_json=res["drivers_json"],
        shap_json=res["shap_json"]
    )
    
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return assessment

@router.get("/{id}/assessments/latest", response_model=schemas.RiskAssessmentResponse)
def get_latest_assessment(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    assessment = db.query(models.RiskAssessment).filter(models.RiskAssessment.patient_id == id).order_by(models.RiskAssessment.created_at.desc()).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="No assessments run for this patient")
    return assessment

@router.get("/{id}/assessments/history", response_model=List[schemas.RiskAssessmentResponse])
def get_assessment_history(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return db.query(models.RiskAssessment).filter(models.RiskAssessment.patient_id == id).order_by(models.RiskAssessment.created_at.desc()).all()
