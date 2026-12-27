"""
Safe, idempotent additive schema updater for existing MySQL / SQLite databases.

Why this exists:
SQLAlchemy's Base.metadata.create_all() creates NEW tables, but does NOT alter
existing tables to add new columns. This helper checks existing columns via
sqlalchemy.inspect(engine) and runs only missing ADD COLUMN statements — never
drops, truncates, or modifies existing user data.
"""
import logging
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

logger = logging.getLogger("astitva.migrations")


# (table_name, column_name, mysql_ddl_type, sqlite_ddl_type)
ADDITIVE_COLUMNS = [
    ("users", "role", "VARCHAR(20) NOT NULL DEFAULT 'user'", "VARCHAR(20) NOT NULL DEFAULT 'user'"),
    ("saathi_requests", "pathway", "VARCHAR(30) NULL DEFAULT 'unsure'", "VARCHAR(30) DEFAULT 'unsure'"),
    ("saathi_requests", "target_language", "VARCHAR(20) NULL DEFAULT 'en'", "VARCHAR(20) DEFAULT 'en'"),
    ("saathi_requests", "conversation_history", "JSON NULL", "JSON"),
    ("saathi_requests", "complaint_draft", "JSON NULL", "JSON"),
    ("saathi_requests", "updated_at", "DATETIME NULL", "DATETIME"),
    ("support_resources", "subcategory", "VARCHAR(100) NULL", "VARCHAR(100)"),
    ("support_resources", "district", "VARCHAR(100) NULL", "VARCHAR(100)"),
    ("support_resources", "locality", "VARCHAR(150) NULL", "VARCHAR(150)"),
    ("support_resources", "opening_hours", "VARCHAR(150) NULL", "VARCHAR(150)"),
    ("support_resources", "source_name", "VARCHAR(160) NULL", "VARCHAR(160)"),
    ("support_resources", "problem_tags", "VARCHAR(300) NULL", "VARCHAR(300)"),
    ("support_resources", "latitude", "DOUBLE NULL", "REAL"),
    ("support_resources", "longitude", "DOUBLE NULL", "REAL"),
    ("support_resources", "coordinate_source", "VARCHAR(60) NULL", "VARCHAR(60)"),
    ("support_resources", "verification_status", "VARCHAR(20) NOT NULL DEFAULT 'pending'", "VARCHAR(20) NOT NULL DEFAULT 'pending'"),
]


def run_safe_migrations(engine: Engine) -> list:
    """Apply missing additive columns safely. Returns list of applied changes."""
    applied = []
    dialect = engine.dialect.name
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    with engine.begin() as conn:
        for table, column, mysql_def, sqlite_def in ADDITIVE_COLUMNS:
            if table not in existing_tables:
                continue
            cols = {c["name"] for c in inspector.get_columns(table)}
            if column in cols:
                continue
            col_def = sqlite_def if dialect == "sqlite" else mysql_def
            sql = f"ALTER TABLE {table} ADD COLUMN {column} {col_def}"
            try:
                conn.execute(text(sql))
                logger.info("Applied additive migration: %s.%s", table, column)
                applied.append(f"{table}.{column}")
            except Exception as exc:
                logger.error("Failed additive migration %s.%s: %s", table, column, exc)
                raise
    return applied
