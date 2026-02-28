import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

url: str = os.getenv("SUPABASE_URL")
key: str = os.getenv("SUPABASE_KEY")

try:
    print(f"Connecting to Supabase at: {url}")
    supabase: Client = create_client(url, key)

    # Supabase Python client doesn't support raw DDL well,
    # so we will use the rest API interface or a direct SQL creation query if allowed.
    # Typically, tables in Supabase need to be created via the web dash.
    
    # Let's test if the connection simply works:
    res = supabase.table('patients').select('*').limit(1).execute()
    print("Test query: ", res)

except Exception as e:
    print(f"Connection/Table Error: {e}")
