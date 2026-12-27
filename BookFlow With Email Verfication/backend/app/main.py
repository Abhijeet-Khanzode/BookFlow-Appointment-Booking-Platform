from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from sqlalchemy import text

from app.core.config import settings
from app.core.database import engine, Base
from app.utils.exceptions import AppException
import app.models

# Automatically create database tables if they do not exist yet
Base.metadata.create_all(bind=engine)

def run_auto_migrations():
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

run_auto_migrations()

from app.routers import (
    auth_router,
    business_router,
    staff_router,
    service_router,
    customer_router,
    appointment_router,
    dashboard_router,
    user_router,
    customer_portal_router,
    queue_router,
)

app = FastAPI(
    title=settings.APP_NAME,
    description="One Appointment Platform for Every Business.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": "Validation error", "errors": exc.errors()},
    )


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


app.include_router(auth_router.router)
app.include_router(user_router.router)
app.include_router(business_router.router)
app.include_router(staff_router.router)
app.include_router(service_router.router)
app.include_router(customer_router.router)
app.include_router(appointment_router.router)
app.include_router(dashboard_router.router)
app.include_router(customer_portal_router.router)
app.include_router(queue_router.router)
