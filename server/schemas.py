from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Any
from datetime import datetime

# Auth Schemas
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "Clinician"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    class Config:
        from_attributes = True

# Patient Schemas
class PatientCreate(BaseModel):
    full_name: str
    gender: str
    age: float
    smoking_history: str
    hypertension: int = 0
    heart_disease: int = 0
    # Optional lab data creation at the same time
    bmi: Optional[float] = None
    hba1c_level: Optional[float] = None
    blood_glucose_level: Optional[float] = None

class PatientResponse(BaseModel):
    id: str
    full_name: str
    gender: str
    age: float
    smoking_history: str
    hypertension: int
    heart_disease: int
    created_at: datetime
    updated_at: datetime
    # Computed display fields (enriched by the endpoint)
    risk_score: Optional[float] = None
    status: Optional[str] = None
    last_visit: Optional[str] = None
    next_action: Optional[str] = None
    class Config:
        from_attributes = True

class PatientUpdate(BaseModel):
    full_name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[float] = None
    smoking_history: Optional[str] = None
    hypertension: Optional[int] = None
    heart_disease: Optional[int] = None

# Lab Schemas
class LabCreate(BaseModel):
    bmi: float
    hba1c_level: float
    blood_glucose_level: float
    systolic_bp: Optional[float] = None

class LabResponse(BaseModel):
    id: int
    patient_id: str
    bmi: float
    hba1c_level: float
    blood_glucose_level: float
    systolic_bp: Optional[float]
    recorded_at: datetime
    class Config:
        from_attributes = True

# Risk Assessment
class RiskAssessmentResponse(BaseModel):
    id: int
    patient_id: str
    labs_id: int
    risk_score: float
    risk_category: str
    model_confidence: float
    uncertainty: float
    drivers_json: str
    shap_json: str
    created_at: datetime
    class Config:
        from_attributes = True

# Reports
class ReportCreate(BaseModel):
    assessment_id: Optional[int] = None
    clinician_notes: Optional[str] = None
    patient_summary: Optional[str] = None
    status: str = "Draft"

class ReportResponse(BaseModel):
    id: int
    patient_id: str
    assessment_id: Optional[int]
    clinician_notes: Optional[str]
    patient_summary: Optional[str]
    status: str
    pdf_path: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

# Simulator
class SimulateRequest(BaseModel):
    bmi: float
    hba1c_level: float
    blood_glucose_level: float
    systolic_bp: Optional[float] = None
    age: float
    gender: str
    smoking_history: str
    hypertension: int
    heart_disease: int
