# AI-First CRM HCP Module

This repository implements an AI-first Healthcare Professional (HCP) CRM module with a `Log Interaction Screen` that supports both:
- a **structured form** for direct interaction logging
- a **conversational chat interface** powered by a LangGraph-style AI Agent

## Architecture

### Frontend
- React with Redux Toolkit
- Vite development environment
- Interactive dual mode logging screen with HCP selection, chat agent, structured interaction form, timeline, follow-ups, and briefing recommendations
- Google Inter font loaded via CSS

### Backend
- FastAPI Python backend
- SQLAlchemy ORM with SQLite by default
- AI Agent tooling implemented in `backend/agent.py`
- REST endpoints for HCPs, interactions, follow-ups, and detailing briefs

### LangGraph Agent Role
The LangGraph-style agent manages HCP interaction workflows by interpreting user requests and calling the appropriate tool:
1. **Search HCP Profile** - retrieves profile and preferences
2. **Log Interaction** - stores interaction records with sentiment, product, and notes extraction
3. **Edit Interaction** - modifies existing logged interaction fields
4. **Schedule Follow-Up** - creates follow-up tasks linked to HCP interactions
5. **Generate Detailing Brief** - synthesizes a tailored scientific briefing

## Run Instructions

### Backend
1. From the repository root:
```powershell
python -m pip install -r requirements.txt
```
2. Start the FastAPI server:
```powershell
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend
1. Open a second terminal and navigate to `frontend`:
```powershell
cd frontend
npm install
npm run dev
```
2. Open the Vite URL printed in the terminal, usually `http://localhost:5173`

## Environment Variables
- `DATABASE_URL` (optional): e.g. `sqlite:///./backend/crm.db` or `postgresql+psycopg2://user:pass@host/db`
- `GROQ_API_KEY` (optional): API key for integrating with Groq models if available

## Notes for Submission
- The app is intentionally designed to support the required LangGraph-like tool flow
- The conversational mode demonstrates all 5 AI agent tools
- The structured form supports direct CRM logging into SQL

## Submission Link
Please submit the GitHub repository link here:
https://forms.gle/mkgZPhtkFtnvLJCz7
