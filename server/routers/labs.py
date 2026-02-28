from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models
import schemas
from database import get_db
from routers.auth import get_current_user

router = APIRouter(prefix="/patients", tags=["labs"])

@router.post("/{id}/labs", response_model=schemas.LabResponse)
def create_lab(
    id: str, 
    lab: schemas.LabCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    patient = db.query(models.Patient).filter(models.Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    new_lab = models.Lab(
        patient_id=id,
        bmi=lab.bmi,
        hba1c_level=lab.hba1c_level,
        blood_glucose_level=lab.blood_glucose_level,
        systolic_bp=lab.systolic_bp
    )
    db.add(new_lab)
    
    # Also update the patient's record to reflect latest general health indicators
    # As requested in the prompt: "Save Changes" updates labs record (new lab entry)
    db.commit()
    db.refresh(new_lab)
    return new_lab

@router.get("/{id}/labs/latest", response_model=schemas.LabResponse)
def get_latest_lab(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    lab = db.query(models.Lab).filter(models.Lab.patient_id == id).order_by(models.Lab.recorded_at.desc()).first()
    if not lab:
        raise HTTPException(status_code=404, detail="No labs found for patient")
    return lab

@router.get("/{id}/labs/history", response_model=List[schemas.LabResponse])
def get_lab_history(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    labs = db.query(models.Lab).filter(models.Lab.patient_id == id).order_by(models.Lab.recorded_at.desc()).all()
    return labs
