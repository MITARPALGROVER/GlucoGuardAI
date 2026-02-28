from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models

# Routers
from routers import auth, patients, labs, dashboard, risk, reports

# Create Database Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="GlucoGuard AI - Local Offline MVP")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root Dependency Verification
@app.get("/")
def read_root():
    return {"status": "GlucoGuard AI Local Server is actively running"}

# Include all modular REST routes
app.include_router(auth.router)
app.include_router(patients.router)
app.include_router(labs.router)
app.include_router(dashboard.router)
app.include_router(risk.router)
app.include_router(reports.router)
