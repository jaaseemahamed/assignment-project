import os
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional

from backend.database import init_db, get_db, HCP as DB_HCP, Interaction as DB_Interaction, FollowUp as DB_FollowUp, DetailingBrief as DB_DetailingBrief
import backend.schemas as schemas
from backend.agent import process_agent_message, tool_log_interaction, tool_edit_interaction, tool_schedule_follow_up, tool_generate_detailing_brief

# Initialize FastAPI application
app = FastAPI(
    title="AI-First CRM HCP Module API",
    description="Backend API powered by FastAPI, SQLAlchemy, and LangGraph Agent Tools for managing life science HCP interactions.",
    version="1.0.0"
)

# Configure CORS to allow frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    """Run database creation and seed initial data on application start."""
    init_db()

@app.get("/")
def read_root():
    return {"message": "Welcome to the AI-First CRM HCP API. Documentation available at /docs"}

# --- HCP ENDPOINTS ---

@app.get("/hcps", response_model=List[schemas.HCP])
def get_hcps(db: Session = Depends(get_db)):
    """Fetch all Healthcare Professionals (HCPs)."""
    return db.query(DB_HCP).all()

@app.get("/hcps/{hcp_id}")
def get_hcp_details(hcp_id: int, db: Session = Depends(get_db)):
    """Fetch detailed profile, interactions, follow-ups, and briefs for a specific HCP."""
    hcp = db.query(DB_HCP).filter(DB_HCP.id == hcp_id).first()
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
        
    interactions = db.query(DB_Interaction).filter(DB_Interaction.hcp_id == hcp_id).order_by(DB_Interaction.id.desc()).all()
    followups = db.query(DB_FollowUp).filter(DB_FollowUp.hcp_id == hcp_id).order_by(DB_FollowUp.due_date.asc()).all()
    briefs = db.query(DB_DetailingBrief).filter(DB_DetailingBrief.hcp_id == hcp_id).order_by(DB_DetailingBrief.id.desc()).all()
    
    return {
        "profile": hcp,
        "interactions": interactions,
        "followups": followups,
        "briefs": briefs
    }

# --- STRUCTURED INTERACTION ENDPOINTS ---

@app.get("/interactions", response_model=List[schemas.Interaction])
def list_interactions(db: Session = Depends(get_db)):
    """Get all logged interactions across all HCPs."""
    return db.query(DB_Interaction).order_by(DB_Interaction.id.desc()).all()

@app.post("/interactions", response_model=schemas.Interaction)
def create_interaction(interaction: schemas.InteractionCreate, db: Session = Depends(get_db)):
    """Log an interaction using the Structured Form."""
    # Call the tool directly to ensure the exact same logic is executed
    res = tool_log_interaction(
        hcp_id=interaction.hcp_id,
        summary=interaction.summary,
        interaction_type=interaction.interaction_type,
        products=interaction.products,
        sentiment=interaction.sentiment,
        notes=interaction.notes,
        db=db
    )
    if res["status"] == "error":
        raise HTTPException(status_code=400, detail=res["message"])
        
    # Fetch and return the database record
    db_record = db.query(DB_Interaction).filter(DB_Interaction.id == res["interaction_id"]).first()
    return db_record

@app.put("/interactions/{interaction_id}", response_model=schemas.Interaction)
def update_interaction(interaction_id: int, field_name: str, new_value: str, db: Session = Depends(get_db)):
    """Edit a logged interaction (REST endpoint backing the Edit Interaction tool)."""
    res = tool_edit_interaction(
        interaction_id=interaction_id,
        field_name=field_name,
        new_value=new_value,
        db=db
    )
    if res["status"] == "error":
        raise HTTPException(status_code=400, detail=res["message"])
        
    db_record = db.query(DB_Interaction).filter(DB_Interaction.id == interaction_id).first()
    return db_record

# --- FOLLOW-UP ENDPOINTS ---

@app.get("/followups", response_model=List[schemas.FollowUp])
def list_followups(db: Session = Depends(get_db)):
    """List all scheduled follow-up tasks."""
    return db.query(DB_FollowUp).order_by(DB_FollowUp.due_date.asc()).all()

@app.post("/followups", response_model=schemas.FollowUp)
def create_followup(followup: schemas.FollowUpCreate, db: Session = Depends(get_db)):
    """Manually schedule a follow-up action item."""
    res = tool_schedule_follow_up(
        hcp_id=followup.hcp_id,
        title=followup.title,
        due_date=followup.due_date,
        notes=followup.notes,
        interaction_id=followup.interaction_id,
        db=db
    )
    if res["status"] == "error":
        raise HTTPException(status_code=400, detail=res["message"])
        
    db_record = db.query(DB_FollowUp).filter(DB_FollowUp.id == res["follow_up_id"]).first()
    return db_record

# --- DETAILING BRIEF ENDPOINTS ---

@app.get("/briefs/{hcp_id}", response_model=List[schemas.DetailingBrief])
def get_briefs(hcp_id: int, db: Session = Depends(get_db)):
    """Retrieve all detailing briefs generated for a specific HCP."""
    return db.query(DB_DetailingBrief).filter(DB_DetailingBrief.hcp_id == hcp_id).order_by(DB_DetailingBrief.id.desc()).all()

@app.post("/briefs/{hcp_id}", response_model=schemas.DetailingBrief)
def generate_brief(hcp_id: int, db: Session = Depends(get_db)):
    """Generate a scientific detailing brief recommendation using Tool 5."""
    res = tool_generate_detailing_brief(hcp_id, db)
    if res["status"] == "error":
        raise HTTPException(status_code=400, detail=res["message"])
        
    db_record = db.query(DB_DetailingBrief).filter(DB_DetailingBrief.id == res["brief_id"]).first()
    return db_record

# --- LANGGRAPH AGENT CHAT ENDPOINT ---

@app.post("/agent/chat", response_model=schemas.ChatResponse)
def agent_chat(request: schemas.ChatRequest):
    """
    Interact with the LangGraph CRM Agent.
    Accepts free-form user message and processes it via LangGraph tools.
    """
    res = process_agent_message(
        message=request.message,
        current_hcp_id=request.hcp_id,
        draft_state=request.state_draft
    )
    return res
