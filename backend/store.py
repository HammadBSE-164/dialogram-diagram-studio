"""Storage selector: PostgreSQL when DATABASE_URL is set, otherwise the local JSON store."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

if os.getenv("DATABASE_URL"):
    from store_pg import *  # noqa: F401,F403
else:
    from store_json import *  # noqa: F401,F403
