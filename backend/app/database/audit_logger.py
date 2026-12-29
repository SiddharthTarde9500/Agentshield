
# AgentShield - Explainable Security Audit Logger

import sqlite3
import json

from pathlib import Path
from datetime import datetime, timezone


# ==========================================
# DATABASE CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parents[2]

DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "agentshield.db"


# ==========================================
# DATABASE INITIALIZATION + MIGRATION
# ==========================================

def initialize_database(db_path=DB_PATH):

    db_path = Path(db_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(db_path) as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS security_events (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                timestamp TEXT NOT NULL,

                tool_name TEXT NOT NULL,

                decision TEXT NOT NULL,

                reason TEXT NOT NULL,

                taint_labels TEXT,

                risk_category TEXT,

                severity TEXT,

                source_ids TEXT,

                transformation_history TEXT,

                explanation TEXT
            )
        """)

        # Support existing databases.
        existing_columns = {
            row[1]
            for row in connection.execute(
                "PRAGMA table_info(security_events)"
            ).fetchall()
        }

        new_columns = {
            "risk_category": "TEXT",
            "severity": "TEXT",
            "source_ids": "TEXT",
            "transformation_history": "TEXT",
            "explanation": "TEXT"
        }

        for column, column_type in new_columns.items():

            if column not in existing_columns:

                connection.execute(
                    f"ALTER TABLE security_events "
                    f"ADD COLUMN {column} {column_type}"
                )

        connection.commit()


# ==========================================
# LOG SECURITY EVENT
# ==========================================

def log_security_event(
    tool_name,
    decision,
    reason,
    taint_labels=None,
    risk_category=None,
    severity=None,
    source_ids=None,
    transformation_history=None,
    explanation=None,
    db_path=DB_PATH
):

    initialize_database(db_path)

    timestamp = datetime.now(timezone.utc).isoformat()

    labels_json = json.dumps(taint_labels or [])

    sources_json = json.dumps(source_ids or [])

    transformations_json = json.dumps(
        transformation_history or []
    )

    explanation_json = json.dumps(
        explanation or {}
    )

    with sqlite3.connect(db_path) as connection:

        cursor = connection.execute("""

            INSERT INTO security_events (

                timestamp,
                tool_name,
                decision,
                reason,
                taint_labels,
                risk_category,
                severity,
                source_ids,
                transformation_history,
                explanation

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

        """, (

            timestamp,
            tool_name,
            decision,
            reason,
            labels_json,
            risk_category,
            severity,
            sources_json,
            transformations_json,
            explanation_json

        ))

        connection.commit()

        return cursor.lastrowid


# ==========================================
# RETRIEVE SECURITY EVENTS
# ==========================================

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

        events = []

        for row in rows:

            event = dict(row)

            # Convert JSON strings into Python objects.

            json_fields = [
                "taint_labels",
                "source_ids",
                "transformation_history",
                "explanation"
            ]

            for field in json_fields:

                try:

                    event[field] = json.loads(
                        event[field] or (
                            "{}" if field == "explanation" else "[]"
                        )
                    )

                except (json.JSONDecodeError, TypeError):

                    event[field] = (
                        {} if field == "explanation" else []
                    )

            events.append(event)

        return events
