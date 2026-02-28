from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="Clinician") # Clinician / Researcher / Admin
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    audit_logs = relationship("AuditLog", back_populates="user")
    patients = relationship("Patient", back_populates="doctor")

class Patient(Base):
    __tablename__ = "patients"

    id = Column(String, primary_key=True, index=True) # e.g., P-8648
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    full_name = Column(String)
    gender = Column(String)
    age = Column(Float)
    smoking_history = Column(String)
    hypertension = Column(Integer, default=0) # 0 or 1
    heart_disease = Column(Integer, default=0) # 0 or 1
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    doctor = relationship("User", back_populates="patients")
    labs = relationship("Lab", back_populates="patient", cascade="all, delete-orphan")
    risk_assessments = relationship("RiskAssessment", back_populates="patient", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="patient", cascade="all, delete-orphan")

class Lab(Base):
    __tablename__ = "labs"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, ForeignKey("patients.id"))
    bmi = Column(Float)
    hba1c_level = Column(Float)
    blood_glucose_level = Column(Float)
    systolic_bp = Column(Float, nullable=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="labs")
    risk_assessment = relationship("RiskAssessment", back_populates="lab", uselist=False, cascade="all, delete-orphan")

class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, ForeignKey("patients.id"))
    labs_id = Column(Integer, ForeignKey("labs.id"))
    risk_score = Column(Float) # 0-100
    risk_category = Column(String) # LOW/MED/HIGH
    model_confidence = Column(Float) # 0-100
    uncertainty = Column(Float) # 0-100
    drivers_json = Column(String) # JSON string of top features
    shap_json = Column(String) # JSON string of shap breakdown
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="risk_assessments")
    lab = relationship("Lab", back_populates="risk_assessment")
    report = relationship("Report", back_populates="assessment", uselist=False)

class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, ForeignKey("patients.id"))
    assessment_id = Column(Integer, ForeignKey("risk_assessments.id"), nullable=True)
    clinician_notes = Column(String, nullable=True)
    patient_summary = Column(String, nullable=True)
    status = Column(String, default="Draft") # Draft or Finalized
    pdf_path = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="reports")
    assessment = relationship("RiskAssessment", back_populates="report")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    action = Column(String)
    meta_json = Column(String, nullable=True) # JSON details
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")
