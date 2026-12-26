# AgentShield - Security Audit Logger

import sqlite3
import json

from pathlib import Path
from datetime import datetime, timezone


# Database location
BASE_DIR = Path(__file__).resolve().parents[2]

DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "agentshield.db"


def initialize_database(db_path=DB_PATH):

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(db_path) as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS security_events (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                timestamp TEXT NOT NULL,

                tool_name TEXT NOT NULL,

                decision TEXT NOT NULL,

                reason TEXT NOT NULL,

                taint_labels TEXT
            )
        """)

        connection.commit()


def log_security_event(
    tool_name,
    decision,
    reason,
    taint_labels=None,
    db_path=DB_PATH
):

    initialize_database(db_path)

    timestamp = datetime.now(timezone.utc).isoformat()

    labels = json.dumps(taint_labels or [])

    with sqlite3.connect(db_path) as connection:

        cursor = connection.execute("""

            INSERT INTO security_events (

                timestamp,
                tool_name,
                decision,
                reason,
                taint_labels

            )

            VALUES (?, ?, ?, ?, ?)

        """, (
            timestamp,
            tool_name,
            decision,
            reason,
            labels
        ))

        connection.commit()

        return cursor.lastrowid


def get_security_events(limit=100, db_path=DB_PATH):

    initialize_database(db_path)

    with sqlite3.connect(db_path) as connection:

        connection.row_factory = sqlite3.Row

        rows = connection.execute("""

            SELECT *
            FROM security_events
            ORDER BY id DESC
            LIMIT ?

        """, (limit,)).fetchall()

        return [dict(row) for row in rows]