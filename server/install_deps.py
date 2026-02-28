import sys
import subprocess
import traceback

with open("install_deps.log", "w") as f:
    f.write(f"Using python executable: {sys.executable}\n")
    try:
        f.write("Starting PIP install...\n")
        output = subprocess.check_output([sys.executable, "-m", "pip", "install", "--no-cache-dir", "-r", "requirements.txt"], stderr=subprocess.STDOUT, text=True)
        f.write(output)
        f.write("\nDependencies installed successfully.\n")
        
        # Verify imports
        f.write("Testing imports...\n")
        import shap
        import supabase
        import dotenv
        f.write("\nVerification OK: All modules imported successfully.")
    except subprocess.CalledProcessError as e:
        f.write(f"\nFailed to install dependencies, process output:\n{e.output}")
    except Exception as e:
        f.write(f"\nFailed tests: {e}\n{traceback.format_exc()}")
