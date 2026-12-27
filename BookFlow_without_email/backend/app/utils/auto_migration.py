from sqlalchemy import text
from app.core.database import engine


def run_auto_migrations():
    """Execute DDL statements to ensure enum types and queue columns exist on database startup."""
    statements = [
        """
        DO $$ BEGIN
            CREATE TYPE staff_live_status AS ENUM ('not_started', 'available', 'delayed', 'on_break', 'offline');
        EXCEPTION WHEN duplicate_object THEN null;
        END $$;
        """,
        """
        DO $$ BEGIN
            CREATE TYPE queue_status AS ENUM ('waiting', 'called', 'in_progress', 'done', 'skipped');
        EXCEPTION WHEN duplicate_object THEN null;
        END $$;
        """,
        "ALTER TABLE staff ADD COLUMN IF NOT EXISTS current_status VARCHAR(50) DEFAULT 'not_started';",
        "ALTER TABLE staff ADD COLUMN IF NOT EXISTS delay_minutes INTEGER DEFAULT 0;",
        "ALTER TABLE staff ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP DEFAULT NOW();",
        "ALTER TABLE staff ADD COLUMN IF NOT EXISTS status_note VARCHAR(255);",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS token_number INTEGER;",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMP;",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS served_at TIMESTAMP;",
        "ALTER TABLE appointments ADD COLUMN IF NOT EXISTS queue_status VARCHAR(50) DEFAULT 'waiting';",
    ]
    try:
        with engine.connect() as conn:
            conn.execution_options(isolation_level="AUTOCOMMIT")
            for stmt in statements:
                try:
                    conn.execute(text(stmt))
                except Exception as e:
                    print(f"Migration statement note: {e}")
    except Exception as e:
        print(f"Auto migration error: {e}")
