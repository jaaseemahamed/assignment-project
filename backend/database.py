import os
import datetime
from sqlalchemy import create_engine, Column, Integer, String, ForeignKey, Text, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./crm.db")

engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    specialty = Column(String(100), nullable=False)
    hospital = Column(String(150), nullable=False)
    email = Column(String(100), unique=True, index=True)
    phone = Column(String(20), nullable=True)
    preferences = Column(Text, nullable=True) # e.g. prefers clinical data, busy mornings
    last_interaction_date = Column(String(50), nullable=True)

    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")
    followups = relationship("FollowUp", back_populates="hcp", cascade="all, delete-orphan")
    briefs = relationship("DetailingBrief", back_populates="hcp", cascade="all, delete-orphan")

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_date = Column(String(50), nullable=False)
    interaction_type = Column(String(50), nullable=False) # In-person, Video Call, Email, Phone
    summary = Column(Text, nullable=False)
    products = Column(String(200), nullable=True) # comma separated
    sentiment = Column(String(50), nullable=True) # Positive, Neutral, Negative, Inquisitive
    raw_text = Column(Text, nullable=True) # store conversational input if any
    notes = Column(Text, nullable=True)

    hcp = relationship("HCP", back_populates="interactions")
    followups = relationship("FollowUp", back_populates="interaction")

class FollowUp(Base):
    __tablename__ = "followups"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    title = Column(String(200), nullable=False)
    due_date = Column(String(50), nullable=False)
    status = Column(String(50), default="Pending") # Pending, Completed
    notes = Column(Text, nullable=True)

    hcp = relationship("HCP", back_populates="followups")
    interaction = relationship("Interaction", back_populates="followups")

class DetailingBrief(Base):
    __tablename__ = "detailing_briefs"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    talking_points = Column(Text, nullable=False)
    clinical_evidence = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=False)

    hcp = relationship("HCP", back_populates="briefs")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    Base.metadata.create_all(bind=engine)
    
    # Seed data if HCP table is empty
    db = SessionLocal()
    try:
        if db.query(HCP).count() == 0:
            print("Seeding database with initial life science CRM data...")
            # 1. Seed HCPs
            hcp_list = [
                HCP(
                    name="Dr. Elizabeth Vance",
                    specialty="Cardiology",
                    hospital="St. Jude Heart Institute",
                    email="elizabeth.vance@stjude.org",
                    phone="+1-555-0192",
                    preferences="Values peer-reviewed clinical trial data. Prefers concise, chart-heavy in-person interactions. Very interested in pediatric cardiology safety profiles.",
                    last_interaction_date="2026-05-10"
                ),
                HCP(
                    name="Dr. Arjun Patel",
                    specialty="Oncology",
                    hospital="Metro Oncology and Cancer Care",
                    email="a.patel@metrooncology.com",
                    phone="+1-555-0143",
                    preferences="Extremely busy. Prefers follow-ups via email rather than phone. Interested in patient-assistance programs and co-pay cards.",
                    last_interaction_date="2026-05-14"
                ),
                HCP(
                    name="Dr. Sarah Jenkins",
                    specialty="Pediatrics",
                    hospital="Oakridge Pediatric Clinic",
                    email="sjenkins@oakridgekids.com",
                    phone="+1-555-0178",
                    preferences="Warm communicator. Focuses on patient-centric outcomes. Interested in liquid formulation alternatives and pediatric adherence rates.",
                    last_interaction_date="2026-05-18"
                ),
                HCP(
                    name="Dr. Marcus Thorne",
                    specialty="Neurology",
                    hospital="University Neurology Center",
                    email="mthorns@universityneurology.edu",
                    phone="+1-555-0210",
                    preferences="Academic focus. Frequently lectures. Appreciates receiving medical slides, references, and mechanism of action videos.",
                    last_interaction_date="2026-05-05"
                )
            ]
            for h in hcp_list:
                db.add(h)
            db.commit()

            # 2. Seed past interactions
            vance = db.query(HCP).filter(HCP.name == "Dr. Elizabeth Vance").first()
            patel = db.query(HCP).filter(HCP.name == "Dr. Arjun Patel").first()
            jenkins = db.query(HCP).filter(HCP.name == "Dr. Sarah Jenkins").first()

            interactions_list = [
                Interaction(
                    hcp_id=vance.id,
                    interaction_date="2026-05-10",
                    interaction_type="In-person",
                    summary="Introduced Cardiotrin for congestive heart failure. Dr. Vance was receptive to the efficacy markers but requested clinical evidence regarding safety in geriatric patients with renal impairment.",
                    products="Cardiotrin",
                    sentiment="Inquisitive",
                    raw_text="Met with Dr. Vance in her clinic. Showed the clinical efficacy charts of Cardiotrin. Receptive but wanted details on geriatric patients with renal issues. Promised to follow up.",
                    notes="Needs renal safety trial data sheet."
                ),
                Interaction(
                    hcp_id=patel.id,
                    interaction_date="2026-05-14",
                    interaction_type="Video Call",
                    summary="Presented clinical trials of Oncoblast-Z. Discussed progression-free survival (PFS) rate improvements (22%). Dr. Patel was impressed by the survival curve but questioned availability under local insurance networks.",
                    products="Oncoblast-Z",
                    sentiment="Positive",
                    raw_text="Oncoblast-Z video call. Discussed PFS of 22% increase. Receptive, asked about insurance coverage and patient co-pay cards. Sent email follow up details.",
                    notes="Send insurance network approval list."
                ),
                Interaction(
                    hcp_id=jenkins.id,
                    interaction_date="2026-05-18",
                    interaction_type="Phone",
                    summary="Quick call to follow up on Pediatrax liquid formulation availability. She mentioned the clinic has seen an increase in seasonal asthma and is looking for fast-acting alternatives.",
                    products="Pediatrax",
                    sentiment="Neutral",
                    raw_text="Called Sarah regarding Pediatrax liquid. Said she is seeing high asthma cases. Wants to see liquid pediatric sample pack.",
                    notes="Drop off liquid samples next week."
                )
            ]
            for i in interactions_list:
                db.add(i)
            db.commit()

            # 3. Seed follow-ups
            followup_list = [
                FollowUp(
                    hcp_id=vance.id,
                    interaction_id=1,
                    title="Provide Cardiotrin Renal Safety Clinical Briefing",
                    due_date="2026-05-25",
                    status="Pending",
                    notes="Email PDF of phase 3 renal subgroup analysis."
                ),
                FollowUp(
                    hcp_id=patel.id,
                    interaction_id=2,
                    title="Send Co-Pay Card PDFs & Insurance Directory",
                    due_date="2026-05-22",
                    status="Pending",
                    notes="Email insurance list and active link to co-pay website."
                )
            ]
            for f in followup_list:
                db.add(f)
            db.commit()

            # 4. Seed detailing briefs
            briefs_list = [
                DetailingBrief(
                    hcp_id=vance.id,
                    talking_points="Focus on Cardiotrin's dual-action mechanism. Address the renal impairment safety subgroup data (eGFR down to 30 mL/min). Mention the absolute risk reduction of 4.2% in CV death.",
                    clinical_evidence="EMPEROR-Reduced subclass study (Vance et al. 2024), showing consistent safety profile in stage 3 CKD.",
                    created_at="2026-05-15"
                )
            ]
            for b in briefs_list:
                db.add(b)
            db.commit()
            
            print("Database successfully seeded.")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()
