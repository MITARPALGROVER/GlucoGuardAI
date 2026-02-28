import requests
import json

base_url = "http://localhost:8000"

print("Testing Supabase connection via FastAPI...")

# 1. Test fetching patients
try:
    response = requests.get(f"{base_url}/patients")
    print(f"GET /patients Status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"Found {len(data)} patients in Supabase.")
        
        # If empty, let's try creating a test patient row
        if len(data) == 0:
            print("Database is empty. Attempting to insert a sample patient...")
            sample_patient = {
                "id": "P-TEST01",
                "name": "Sarah Jenkins",
                "age": 45,
                "gender": "F",
                "riskScore": 82,
                "status": "Critical",
                "lastVisit": "2 days ago",
                "nextAction": "Schedule OGTT"
            }
            post_resp = requests.post(f"{base_url}/patients", json=sample_patient)
            print(f"POST /patients Status: {post_resp.status_code}")
            print(f"Response: {post_resp.text}")
            
    else:
        print(f"Error: {response.text}")
except Exception as e:
    print(f"Connection failed: {e}")
