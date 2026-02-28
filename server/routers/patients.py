from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import models
import schemas
from database import get_db
from routers.auth import get_current_user
import uuid
from datetime import datetime

router = APIRouter(prefix="/patients", tags=["patients"])


def compute_risk_status(score: Optional[float]) -> str:
    """Derive a human-readable risk category from a numeric score."""
    if score is None:
        return "Pending"
    if score >= 75:
        return "Critical"
    if score >= 50:
        return "Elevated"
    if score >= 25:
        return "Moderate"
    return "Low Risk"


def enrich_patient(patient: models.Patient, db: Session) -> dict:
    """Add computed display fields to a patient dict."""
    d = {c.name: getattr(patient, c.name) for c in patient.__table__.columns}

    # Pull the latest lab record for this patient
    latest_lab = (
        db.query(models.Lab)
        .filter(models.Lab.patient_id == patient.id)
        .order_by(models.Lab.recorded_at.desc())
        .first()
    )

    # Compute a simple risk score from HbA1c + glucose if no ML score stored
    risk_score = None
    if latest_lab:
        hba1c = latest_lab.hba1c_level or 0
        glucose = latest_lab.blood_glucose_level or 0
        # Simple heuristic: HbA1c > 6.5 = diabetic threshold; glucose > 200 = concern
        risk_score = min(100.0, round((hba1c / 10.0 * 50) + (glucose / 300.0 * 50), 1))
        d['last_visit'] = latest_lab.recorded_at.strftime('%b %d, %Y')
    else:
        d['last_visit'] = patient.created_at.strftime('%b %d, %Y')

    d['risk_score'] = risk_score
    d['status'] = compute_risk_status(risk_score)
    d['next_action'] = "Schedule Follow-up" if risk_score and risk_score >= 50 else "Routine Review"
    return d


@router.get("/", response_model=List[schemas.PatientResponse])
def get_patients(
    search: Optional[str] = None,
    page: int = 1,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Scope query to the logged-in doctor's patients only
    query = db.query(models.Patient).filter(models.Patient.doctor_id == current_user.id)
    if search:
        query = query.filter(
            models.Patient.full_name.ilike(f"%{search}%") |
            models.Patient.id.ilike(f"%{search}%")
        )
    limit = 50
    offset = (page - 1) * limit
    patients = query.order_by(models.Patient.created_at.desc()).offset(offset).limit(limit).all()
    return [enrich_patient(p, db) for p in patients]


@router.post("/", response_model=schemas.PatientResponse)
def create_patient(
    patient: schemas.PatientCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # Generate unique patient ID
    random_id = f"P-{str(uuid.uuid4().int)[:4]}"

    new_patient = models.Patient(
        id=random_id,
        doctor_id=current_user.id,   # ← assign to this doctor
        full_name=patient.full_name,
        gender=patient.gender,
        age=patient.age,
        smoking_history=patient.smoking_history,
        hypertension=patient.hypertension,
        heart_disease=patient.heart_disease
    )
    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)

    # Optional: create initial lab entry if lab data was included
    if patient.bmi is not None or patient.hba1c_level is not None or patient.blood_glucose_level is not None:
        initial_lab = models.Lab(
            patient_id=new_patient.id,
            bmi=patient.bmi or 25.0,
            hba1c_level=patient.hba1c_level or 5.5,
            blood_glucose_level=patient.blood_glucose_level or 100.0
        )
        db.add(initial_lab)
        db.commit()

    return enrich_patient(new_patient, db)


@router.get("/{id}", response_model=schemas.PatientResponse)
def get_patient(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    patient = db.query(models.Patient).filter(
        models.Patient.id == id,
        models.Patient.doctor_id == current_user.id   # ← ownership check
    ).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/{id}", response_model=schemas.PatientResponse)
def update_patient(
    id: str,
    patient_update: schemas.PatientUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    patient = db.query(models.Patient).filter(
        models.Patient.id == id,
        models.Patient.doctor_id == current_user.id   # ← ownership check
    ).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    update_data = patient_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(patient, key, value)

    db.commit()
    db.refresh(patient)
    return patient
