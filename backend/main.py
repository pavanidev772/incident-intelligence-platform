
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

import models
import schemas
import auth

from database import engine, Base, get_db


app = FastAPI(
    title="IncidentIQ API",
    description="Secure incident management and investigation platform",
    version="2.0.0"
)

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://incident-intelligence-platform-1.onrender.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -----------------------------------------
# HELPER: CHECK INCIDENT OWNERSHIP
# -----------------------------------------

def get_owned_incident(incident_id, user, db):
    incident = db.query(models.Incident).filter(
        models.Incident.id == incident_id,
        models.Incident.user_id == user.id
    ).first()

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    return incident


# -----------------------------------------
# PUBLIC ROUTES
# -----------------------------------------

@app.get("/")
def home():
    return {
        "message": "IncidentIQ API is running",
        "status": "online"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "IncidentIQ Backend"
    }


# -----------------------------------------
# AUTHENTICATION
# -----------------------------------------

@app.post(
    "/register",
    response_model=schemas.TokenResponse,
    status_code=201
)
def register(
    user_data: schemas.UserRegister,
    db: Session = Depends(get_db)
):
    existing_user = db.query(models.User).filter(
        models.User.email == user_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    new_user = models.User(
        full_name=user_data.full_name,
        email=user_data.email,
        hashed_password=auth.hash_password(user_data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Assign existing unowned incidents to the first registered account.
    db.query(models.Incident).filter(
        models.Incident.user_id.is_(None)
    ).update(
        {"user_id": new_user.id},
        synchronize_session=False
    )

    db.commit()

    token = auth.create_access_token(new_user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": new_user
    }


@app.post(
    "/login",
    response_model=schemas.TokenResponse
)
def login(
    credentials: schemas.UserLogin,
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(
        models.User.email == credentials.email
    ).first()

    if (
        user is None
        or not auth.verify_password(
            credentials.password,
            user.hashed_password
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = auth.create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }


@app.get("/me", response_model=schemas.UserResponse)
def get_my_profile(
    current_user: models.User = Depends(auth.get_current_user)
):
    return current_user


# -----------------------------------------
# INCIDENT MANAGEMENT
# -----------------------------------------

@app.post(
    "/incidents",
    response_model=schemas.IncidentResponse
)
def create_incident(
    incident: schemas.IncidentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    new_incident = models.Incident(
        title=incident.title,
        description=incident.description,
        category=incident.category,
        priority=incident.priority,
        status="Open",
        user_id=current_user.id
    )

    db.add(new_incident)
    db.commit()
    db.refresh(new_incident)

    db.add(models.IncidentActivity(
        incident_id=new_incident.id,
        action="Incident reported"
    ))

    db.commit()

    return new_incident


@app.get(
    "/incidents",
    response_model=List[schemas.IncidentResponse]
)
def get_incidents(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return db.query(models.Incident).filter(
        models.Incident.user_id == current_user.id
    ).order_by(
        models.Incident.created_at.desc()
    ).all()


@app.get("/incidents/{incident_id}")
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    return get_owned_incident(incident_id, current_user, db)


@app.patch("/incidents/{incident_id}/status")
def update_status(
    incident_id: int,
    update: schemas.StatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    incident = get_owned_incident(incident_id, current_user, db)

    incident.status = update.status

    db.add(models.IncidentActivity(
        incident_id=incident.id,
        action=f"Status changed to {update.status}"
    ))

    db.commit()
    db.refresh(incident)

    return {
        "message": "Status updated successfully",
        "status": incident.status
    }


# -----------------------------------------
# INVESTIGATION NOTES
# -----------------------------------------

@app.post("/incidents/{incident_id}/notes")
def add_note(
    incident_id: int,
    note: schemas.NoteCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    incident = get_owned_incident(incident_id, current_user, db)

    new_note = models.IncidentNote(
        incident_id=incident.id,
        content=note.content
    )

    db.add(new_note)

    db.add(models.IncidentActivity(
        incident_id=incident.id,
        action="Investigation note added"
    ))

    db.commit()
    db.refresh(new_note)

    return new_note


@app.get("/incidents/{incident_id}/notes")
def get_notes(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    incident = get_owned_incident(incident_id, current_user, db)

    return db.query(models.IncidentNote).filter(
        models.IncidentNote.incident_id == incident.id
    ).order_by(
        models.IncidentNote.created_at.desc()
    ).all()


@app.get("/incidents/{incident_id}/activities")
def get_activities(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    incident = get_owned_incident(incident_id, current_user, db)

    return db.query(models.IncidentActivity).filter(
        models.IncidentActivity.incident_id == incident.id
    ).order_by(
        models.IncidentActivity.created_at.desc()
    ).all()


# -----------------------------------------
# INCIDENT INVESTIGATION ENGINE
# -----------------------------------------

@app.post("/incidents/{incident_id}/investigate")
def investigate_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    incident = get_owned_incident(incident_id, current_user, db)

    title = incident.title.lower()
    description = incident.description.lower()
    category = incident.category.lower()
    priority = incident.priority.lower()

    combined_text = f"{title} {description} {category}"

    if any(word in combined_text for word in [
        "payment", "transaction", "billing"
    ]):
        possible_causes = [
            "Payment gateway connectivity issue",
            "Third-party payment provider delay",
            "Database transaction timeout"
        ]

        investigation_steps = [
            "Review payment gateway response logs",
            "Check database transaction latency",
            "Verify third-party provider availability",
            "Inspect recent payment service deployments"
        ]

        recommendations = [
            "Check payment provider connectivity",
            "Review failed transaction records",
            "Verify service health before retrying transactions"
        ]

    elif any(word in combined_text for word in [
        "database", "sql", "storage"
    ]):
        possible_causes = [
            "Database connection saturation",
            "Slow database queries",
            "Storage capacity constraints"
        ]

        investigation_steps = [
            "Inspect database connection metrics",
            "Review slow query logs",
            "Check available storage capacity"
        ]

        recommendations = [
            "Review database resource utilization",
            "Identify expensive queries",
            "Check database backup and storage health"
        ]

    elif any(word in combined_text for word in [
        "network", "connection", "timeout", "latency"
    ]):
        possible_causes = [
            "Network connectivity degradation",
            "Service communication timeout",
            "Infrastructure resource contention"
        ]

        investigation_steps = [
            "Review network latency metrics",
            "Check service connectivity",
            "Inspect infrastructure monitoring logs"
        ]

        recommendations = [
            "Identify affected services",
            "Review network health",
            "Monitor response times"
        ]

    else:
        possible_causes = [
            "Application configuration issue",
            "Unexpected service behavior",
            "Infrastructure dependency failure"
        ]

        investigation_steps = [
            "Review application logs",
            "Inspect recent configuration changes",
            "Check dependent service health",
            "Compare current metrics with normal behavior"
        ]

        recommendations = [
            "Collect additional diagnostic information",
            "Identify the affected application components",
            "Monitor the incident while investigating"
        ]

    if priority == "critical":
        impact = "High operational risk. Requires immediate investigation."
        urgency = "Immediate"

    elif priority == "high":
        impact = "Significant service impact may be occurring."
        urgency = "High"

    elif priority == "medium":
        impact = "Moderate operational impact. Monitor closely."
        urgency = "Normal"

    else:
        impact = "Currently classified as low operational impact."
        urgency = "Low"

    db.add(models.IncidentActivity(
        incident_id=incident.id,
        action="Incident investigation analysis generated"
    ))

    db.commit()

    return {
        "incident_id": incident.id,
        "incident_title": incident.title,
        "engine": "IncidentIQ Rule-Based Investigation Engine",
        "analysis_type": "Automated rule-based analysis",
        "priority": incident.priority,
        "urgency": urgency,
        "impact_assessment": impact,
        "possible_root_causes": possible_causes,
        "investigation_steps": investigation_steps,
        "recommendations": recommendations,
        "disclaimer": (
            "These are preliminary suggestions based on incident "
            "text and priority, not verified root causes."
        )
    }
