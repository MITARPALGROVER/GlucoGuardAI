from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import models
from database import get_db
from routers.auth import get_current_user
from datetime import datetime, timedelta

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def compute_risk_score(lab: models.Lab) -> float:
    """Simple heuristic risk score from HbA1c + glucose (0-100)."""
    hba1c = lab.hba1c_level or 0
    glucose = lab.blood_glucose_level or 0
    return min(100.0, round((hba1c / 10.0 * 50) + (glucose / 300.0 * 50), 1))


def risk_category(score: float) -> str:
    if score >= 75:
        return "Critical"
    if score >= 50:
        return "Elevated"
    if score >= 25:
        return "Moderate"
    return "Low Risk"


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    seven_days_ago  = datetime.utcnow() - timedelta(days=7)

    my_patient_ids = [
        p.id for p in db.query(models.Patient.id)
            .filter(models.Patient.doctor_id == current_user.id).all()
    ]

    total_patients = len(my_patient_ids)

    # Get latest lab for every patient
    all_latest_labs = []
    for pid in my_patient_ids:
        lab = (
            db.query(models.Lab)
            .filter(models.Lab.patient_id == pid)
            .order_by(models.Lab.recorded_at.desc())
            .first()
        )
        if lab:
            all_latest_labs.append(lab)

    # Compute stats from lab records
    risk_scores = [compute_risk_score(lab) for lab in all_latest_labs]
    high_risk_alerts = sum(1 for s in risk_scores if s >= 50)
    avg_risk_score = round(sum(risk_scores) / len(risk_scores), 1) if risk_scores else 0

    # Screenings = how many labs were recorded in last 7 days
    screenings_last_7_days = db.query(models.Lab).filter(
        models.Lab.patient_id.in_(my_patient_ids),
        models.Lab.recorded_at >= seven_days_ago
    ).count()

    return {
        "total_patients": total_patients,
        "high_risk_alerts": high_risk_alerts,
        "avg_risk_score": avg_risk_score,
        "screenings": screenings_last_7_days
    }


@router.get("/recent")
def get_recent_patients(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    my_patient_ids = [
        p.id for p in db.query(models.Patient.id)
            .filter(models.Patient.doctor_id == current_user.id).all()
    ]

    # Get the 10 most recent lab records across all this doctor's patients
    recent_labs = (
        db.query(models.Lab)
        .filter(models.Lab.patient_id.in_(my_patient_ids))
        .order_by(models.Lab.recorded_at.desc())
        .limit(10)
        .all()
    )

    results = []
    seen_patient_ids = set()
    for lab in recent_labs:
        if lab.patient_id in seen_patient_ids:
            continue
        seen_patient_ids.add(lab.patient_id)
        patient = db.query(models.Patient).filter(models.Patient.id == lab.patient_id).first()
        if not patient:
            continue
        score = compute_risk_score(lab)
        results.append({
            "patient_id": patient.id,
            "name": patient.full_name,
            "age": patient.age,
            "gender": patient.gender,
            "bmi": lab.bmi,
            "risk_score": score,
            "risk_category": risk_category(score),
            "last_visit": lab.recorded_at.strftime("%b %d, %Y")
        })
    return results


@router.get("/urgent")
def get_urgent_actions(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    my_patient_ids = [
        p.id for p in db.query(models.Patient.id)
            .filter(models.Patient.doctor_id == current_user.id).all()
    ]

    # Collect all patients + their latest lab, sort by computed risk score descending
    patient_scores = []
    for pid in my_patient_ids:
        patient = db.query(models.Patient).filter(models.Patient.id == pid).first()
        lab = (
            db.query(models.Lab)
            .filter(models.Lab.patient_id == pid)
            .order_by(models.Lab.recorded_at.desc())
            .first()
        )
        if patient and lab:
            score = compute_risk_score(lab)
            patient_scores.append((patient, lab, score))

    # Sort by risk score descending, return top 5 elevated/critical patients
    patient_scores.sort(key=lambda x: x[2], reverse=True)
    urgent_patients = [ps for ps in patient_scores if ps[2] >= 50][:5]

    results = []
    for patient, lab, score in urgent_patients:
        results.append({
            "patient_id": patient.id,
            "name": patient.full_name,
            "risk_score": score,
            "risk_category": risk_category(score),
            "drivers": f"HbA1c: {lab.hba1c_level}, Glucose: {lab.blood_glucose_level}, BMI: {lab.bmi}"
        })
    return results
