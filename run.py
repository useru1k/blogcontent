#!/usr/bin/env python3
"""
BlogCollect Launcher
Runs the unified FastAPI backend and dashboard.
"""
import os
import sys
import subprocess
import shutil

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
FRONTEND_DIST = os.path.join(FRONTEND_DIR, "dist")
VENV_DIR = os.path.join(ROOT_DIR, "venv")
VENV_PYTHON = os.path.join(VENV_DIR, "bin", "python3")

def print_banner(port=8000):
    print("\n" + "=" * 65)
    print("  🛡️   BlogCollect — Cybersecurity & CVE Aggregator Dashboard")
    print("=" * 65)
    print(f"  ➜  Dashboard:  http://localhost:{port}")
    print(f"  ➜  API Docs:   http://localhost:{port}/docs")
    print("  ➜  Active Feeds: The Hacker News, Cyber Security News + more")
    print("=" * 65)
    print("  Press Ctrl+C to stop the server.\n")

def ensure_frontend_build():
    """Ensure frontend dist folder exists; if not, build it."""
    if not os.path.exists(FRONTEND_DIST) or not os.path.exists(os.path.join(FRONTEND_DIST, "index.html")):
        print("Frontend dist not found. Building frontend production bundle...")
        npm_cmd = shutil.which("npm")
        if not npm_cmd:
            print("Error: npm not found on PATH. Please install node/npm.")
            sys.exit(1)
        subprocess.run(["npm", "run", "build"], cwd=FRONTEND_DIR, check=True)
        print("Frontend built successfully.")

def main():
    port = 8000
    if len(sys.argv) > 1 and sys.argv[1].isdigit():
        port = int(sys.argv[1])

    # Ensure frontend is built
    ensure_frontend_build()

    # Determine python executable
    python_bin = VENV_PYTHON if os.path.exists(VENV_PYTHON) else sys.executable

    print_banner(port)

    # Launch uvicorn
    cmd = [
        python_bin,
        "-m", "uvicorn",
        "main:app",
        "--host", "0.0.0.0",
        "--port", str(port),
        "--app-dir", BACKEND_DIR
    ]

    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\nStopping BlogCollect dashboard. Goodbye!")

if __name__ == "__main__":
    main()
