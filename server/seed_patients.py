import requests
import json
import random

# Use the full API URL for our patient endpoint.
url = "http://localhost:8000/patients"

# A list of realistic-sounding mock patients to insert into Supabase
mock_patients = [
    {
        "id": "P-8492",
        "name": "Sarah Jenkins",
        "age": 45,
        "gender": "F",
        "riskScore": 82,
        "status": "Critical",
        "lastVisit": "2 days ago",
        "nextAction": "Schedule OGTT"
    },
    {
        "id": "P-3120",
        "name": "Marcus Johnson",
        "age": 52,
        "gender": "M",
        "riskScore": 65,
        "status": "Elevated",
        "lastVisit": "1 week ago",
        "nextAction": "Dietitian Referral"
    },
    {
        "id": "P-9011",
        "name": "Emily Chen",
        "age": 38,
        "gender": "F",
        "riskScore": 24,
        "status": "Low Risk",
        "lastVisit": "3 months ago",
        "nextAction": "Routine Annual"
    }
]

print("Sending mock patients to FastAPI backend -> Supabase...")

success_count = 0
for p in mock_patients:
    try:
        response = requests.post(url, json=p)
        if response.status_code == 200:
            success_count += 1
            print(f"Successfully inserted: {p['name']}")
        else:
            print(f"Failed to insert {p['name']}. Status code: {response.status_code}, Response: {response.text}")
    except Exception as e:
        print(f"Request failed for {p['name']}: {e}")

print(f"\nInsertion complete. {success_count}/{len(mock_patients)} records added.")
