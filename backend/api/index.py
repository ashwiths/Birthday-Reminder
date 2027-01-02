"""Vercel Serverless Python entry point exporting the Flask WSGI `app`."""

import os
import sys
from pathlib import Path

# Ensure serverless imports do not start background APScheduler threads
os.environ.setdefault("VERCEL", "1")

BACKEND_DIR = str(Path(__file__).resolve().parent.parent)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import app  # noqa: E402,F401 - exported for Vercel Python runtime
