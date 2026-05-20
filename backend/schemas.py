from pydantic import BaseModel, Field
from typing import List, Optional

# HCP Schemas
class HCPBase(BaseModel):
    name: str
    specialty: str
    hospital: str
    email: str
    phone: Optional[str] = None
    preferences: Optional[str] = None
    last_interaction_date: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCP(HCPBase):
    id: int

    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    hcp_id: int
    interaction_date: str
    interaction_type: str
    summary: str
    products: Optional[str] = None
    sentiment: Optional[str] = None
    raw_text: Optional[str] = None
    notes: Optional[str] = None

class InteractionCreate(InteractionBase):
    pass

class Interaction(InteractionBase):
    id: int

    class Config:
        from_attributes = True

# Follow-Up Schemas
class FollowUpBase(BaseModel):
    hcp_id: int
    interaction_id: Optional[int] = None
    title: str
    due_date: str
    status: str = "Pending"
    notes: Optional[str] = None

class FollowUpCreate(FollowUpBase):
    pass

class FollowUp(FollowUpBase):
    id: int

    class Config:
        from_attributes = True

# Detailing Brief Schemas
class DetailingBriefBase(BaseModel):
    hcp_id: int
    talking_points: str
    clinical_evidence: Optional[str] = None
    created_at: str

class DetailingBriefCreate(DetailingBriefBase):
    pass

class DetailingBrief(DetailingBriefBase):
    id: int

    class Config:
        from_attributes = True

# Agent-related schemas
class ToolExecution(BaseModel):
    tool_name: str
    description: str
    input_args: str
    output_result: str
    status: str # "success" or "error"

class AgentStateDraft(BaseModel):
    hcp_id: Optional[int] = None
    hcp_name: Optional[str] = None
    interaction_date: Optional[str] = None
    interaction_type: Optional[str] = None
    summary: Optional[str] = None
    products: Optional[str] = None
    sentiment: Optional[str] = None
    notes: Optional[str] = None
    follow_up_title: Optional[str] = None
    follow_up_due_date: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    hcp_id: Optional[int] = None
    # We can pass any existing agent state if we want state persistence across requests in a stateless API,
    # or let the backend handle it. Let's make it highly flexible.
    state_draft: Optional[AgentStateDraft] = None

class ChatResponse(BaseModel):
    reply: str
    logs: List[ToolExecution] = []
    draft: Optional[AgentStateDraft] = None
    finalized: bool = False
