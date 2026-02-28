from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models
import schemas
from database import get_db
from routers.auth import get_current_user

router = APIRouter(prefix="/patients", tags=["reports"])

@router.post("/{id}/reports/draft", response_model=schemas.ReportResponse)
def save_report_draft(id: str, payload: schemas.ReportCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    patient = db.query(models.Patient).filter(models.Patient.id == id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    report = models.Report(
        patient_id=id,
        assessment_id=payload.assessment_id,
        clinician_notes=payload.clinician_notes,
        patient_summary=payload.patient_summary,
        status="Draft"
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

@router.post("/{id}/reports/{report_id}/finalize", response_model=schemas.ReportResponse)
def finalize_report(id: str, report_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    report = db.query(models.Report).filter(models.Report.id == report_id, models.Report.patient_id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    report.status = "Finalized"
    db.commit()
    db.refresh(report)
    return report

@router.get("/{id}/reports/latest", response_model=schemas.ReportResponse)
def get_latest_report(id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    report = db.query(models.Report).filter(models.Report.patient_id == id).order_by(models.Report.created_at.desc()).first()
    if not report:
        raise HTTPException(status_code=404, detail="No reports found")
    return report

# Optional stub for PDF logic
@router.post("/{id}/reports/{report_id}/pdf")
def generate_report_pdf(id: str, report_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    report = db.query(models.Report).filter(models.Report.id == report_id, models.Report.patient_id == id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    # Mock PDF generation
    report.pdf_path = f"/static/reports/{id}_{report_id}.pdf"
    db.commit()
    return {"message": "PDF Generated", "pdf_path": report.pdf_path}
