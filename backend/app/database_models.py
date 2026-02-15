from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, Enum as SQLEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship, sessionmaker
from datetime import datetime
import enum
import uuid
import os

Base = declarative_base()

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./aegisx.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def create_tables():
    Base.metadata.create_all(bind=engine)

# Enums
class UserRole(enum.Enum):
    USER = "user"
    OFFICER = "officer"
    ADMIN = "admin"

class AlertSeverity(enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"

class AlertStatus(enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    RESOLVED = "resolved"

class CaseStatus(enum.Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING_APPROVAL = "pending_approval"
    CLOSED = "closed"

class NotificationType(enum.Enum):
    ALERT = "alert"
    CASE = "case"
    APPROVAL = "approval"
    PAYMENT = "payment"
    FEEDBACK = "feedback"
    GENERAL = "general"

class PaymentStatus(enum.Enum):
    PAID = "paid"
    PENDING = "pending"
    OVERDUE = "overdue"

class GEEAnalysisType(enum.Enum):
    LAND_HOARDING = "land_hoarding"
    ESG_COMPLIANCE = "esg_compliance"

class GEEAnalysisStatus(enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

# Models
class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    name = Column(String)
    email = Column(String, unique=True, index=True)
    phone = Column(String)
    role = Column(SQLEnum(UserRole), default=UserRole.USER)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    parcels = relationship("Parcel", back_populates="owner")
    alerts = relationship("Alert", back_populates="raised_by_user")
    cases_created = relationship("Case", back_populates="created_by_user")
    notifications = relationship("Notification", back_populates="user")

class Parcel(Base):
    __tablename__ = "parcels"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    khasra_no = Column(String, index=True)
    plot_no = Column(String)
    village = Column(String)
    tehsil = Column(String)
    district = Column(String)
    area_hectares = Column(Float)
    area_sq_meters = Column(Float)
    approved_height = Column(Float)
    detected_height = Column(Float)
    approved_usage = Column(String)
    current_usage = Column(String)
    owner_id = Column(String, ForeignKey("users.id"))
    owner_type = Column(String)  # individual, company, government
    industry_type = Column(String)
    coordinates_lat = Column(Float)
    coordinates_lng = Column(Float)
    risk_score = Column(Integer, default=0)
    violation_type = Column(String, default="none")
    violation_probability = Column(Float, default=0)
    payment_status = Column(SQLEnum(PaymentStatus), default=PaymentStatus.PAID)
    last_payment_date = Column(DateTime)
    payment_delay_days = Column(Integer, default=0)
    ndvi = Column(Float)
    ndbi = Column(Float)
    construction_activity = Column(String, default="none")
    vegetation_change = Column(Integer, default=0)
    is_underutilized = Column(Boolean, default=False)
    potential_usage = Column(String)
    estimated_value = Column(Float, default=0)
    monthly_revenue_potential = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    owner = relationship("User", back_populates="parcels")
    alerts = relationship("Alert", back_populates="parcel")
    cases = relationship("Case", back_populates="parcel")
    notifications = relationship("Notification", back_populates="parcel")

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    parcel_id = Column(String, ForeignKey("parcels.id"))
    raised_by = Column(String, ForeignKey("users.id"))
    title = Column(String)
    description = Column(String)
    type = Column(String)  # violation, payment, compliance, encroachment, height, usage
    severity = Column(SQLEnum(AlertSeverity))
    status = Column(SQLEnum(AlertStatus), default=AlertStatus.PENDING)
    priority = Column(Integer, default=50)
    financial_impact = Column(Float, default=0)
    approved_by = Column(String, ForeignKey("users.id"))
    approved_at = Column(DateTime)
    resolved_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    parcel = relationship("Parcel", back_populates="alerts")
    raised_by_user = relationship("User", back_populates="alerts")
    notifications = relationship("Notification", back_populates="alert")

class Case(Base):
    __tablename__ = "cases"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    parcel_id = Column(String, ForeignKey("parcels.id"))
    title = Column(String)
    description = Column(Text)
    status = Column(SQLEnum(CaseStatus), default=CaseStatus.OPEN)
    priority = Column(String, default="medium")  # critical, high, medium, low
    assigned_to = Column(String, ForeignKey("users.id"))
    created_by = Column(String, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    closed_at = Column(DateTime)
    
    # Relationships
    parcel = relationship("Parcel", back_populates="cases")
    notes = relationship("CaseNote", back_populates="case", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="case")

class CaseNote(Base):
    __tablename__ = "case_notes"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    case_id = Column(String, ForeignKey("cases.id"))
    author_id = Column(String, ForeignKey("users.id"))
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    case = relationship("Case", back_populates="notes")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"))
    parcel_id = Column(String, ForeignKey("parcels.id"))
    alert_id = Column(String, ForeignKey("alerts.id"))
    case_id = Column(String, ForeignKey("cases.id"))
    title = Column(String)
    message = Column(Text)
    type = Column(SQLEnum(NotificationType))
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="notifications")
    parcel = relationship("Parcel", back_populates="notifications")
    alert = relationship("Alert", back_populates="notifications")
    case = relationship("Case", back_populates="notifications")

class Invoice(Base):
    __tablename__ = "invoices"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    parcel_id = Column(String, ForeignKey("parcels.id"))
    type = Column(String)  # penalty, lease, fee
    amount = Column(Float)
    status = Column(SQLEnum(PaymentStatus), default=PaymentStatus.PENDING)
    due_date = Column(DateTime)
    paid_at = Column(DateTime)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class Feedback(Base):
    __tablename__ = "feedback"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    parcel_id = Column(String, ForeignKey("parcels.id"))
    alert_id = Column(String, ForeignKey("alerts.id"))
    user_id = Column(String, ForeignKey("users.id"))
    feedback_type = Column(String)  # confirmed, false_positive, needs_more_info
    comments = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

class GEEAnalysis(Base):
    __tablename__ = "gee_analyses"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    analysis_type = Column(SQLEnum(GEEAnalysisType))
    status = Column(SQLEnum(GEEAnalysisStatus), default=GEEAnalysisStatus.PENDING)
    parameters = Column(Text)  # JSON string of analysis parameters
    result_path = Column(String)  # Path to result files
    summary = Column(Text)  # JSON string of summary statistics
    error_message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    
    # Relationships
    land_hoarding_results = relationship("LandHoardingResult", back_populates="analysis")
    esg_compliance_results = relationship("ESGComplianceResult", back_populates="analysis")

class LandHoardingResult(Base):
    __tablename__ = "land_hoarding_results"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    analysis_id = Column(String, ForeignKey("gee_analyses.id"))
    parcel_id = Column(String, ForeignKey("parcels.id"), nullable=True)
    plot_id = Column(String)
    lat = Column(Float)
    lon = Column(Float)
    allotment_date = Column(DateTime)
    analysis_date = Column(DateTime)
    days_since_allotment = Column(Integer)
    baseline_ndbi = Column(Float)
    current_ndbi = Column(Float)
    ndbi_change = Column(Float)
    violation_status = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    analysis = relationship("GEEAnalysis", back_populates="land_hoarding_results")

class ESGComplianceResult(Base):
    __tablename__ = "esg_compliance_results"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    analysis_id = Column(String, ForeignKey("gee_analyses.id"))
    industrial_area_id = Column(String)
    area_name = Column(String)
    baseline_date = Column(DateTime)
    current_date = Column(DateTime)
    buffer_meters = Column(Integer)
    baseline_ndvi = Column(Float)
    current_ndvi = Column(Float)
    ndvi_change = Column(Float)
    ndvi_change_percent = Column(Float)
    violation_detected = Column(Boolean)
    affected_area_hectares = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    analysis = relationship("GEEAnalysis", back_populates="esg_compliance_results")

# Initialize database with sample data
def init_db():
    create_tables()
    db = SessionLocal()
    try:
        # Check if users exist
        existing_users = db.query(User).count()
        if existing_users == 0:
            # Create demo users
            admin = User(
                id="admin-001",
                username="admin",
                password_hash="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIq.z7NQe6",  # admin123
                name="Administrator",
                email="admin@csidc.gov.in",
                phone="7712345678",
                role=UserRole.ADMIN
            )
            officer = User(
                id="officer-001",
                username="officer",
                password_hash="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIq.z7NQe6",  # officer123
                name="Officer Raj",
                email="officer@csidc.gov.in",
                phone="7712345679",
                role=UserRole.OFFICER
            )
            user1 = User(
                id="user-001",
                username="user001",
                password_hash="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIq.z7NQe6",  # user123
                name="Jindal Steel Works",
                email="jindal@company.com",
                phone="7712345680",
                role=UserRole.USER
            )
            user2 = User(
                id="user-002",
                username="user002",
                password_hash="$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIq.z7NQe6",  # user123
                name="Rajesh Kumar Agarwal",
                email="rajesh@company.com",
                phone="7712345681",
                role=UserRole.USER
            )
            
            db.add_all([admin, officer, user1, user2])
            db.commit()
            
            # Create sample parcels
            parcels = [
                Parcel(
                    id="CG-RPR-SLT-001",
                    khasra_no="142/1",
                    plot_no="A-1",
                    village="Siltara",
                    tehsil="Raipur",
                    district="Raipur",
                    area_hectares=2.5,
                    area_sq_meters=25000,
                    approved_height=15,
                    detected_height=15,
                    approved_usage="Heavy Industry",
                    current_usage="Heavy Industry",
                    owner_id="user-001",
                    owner_type="company",
                    industry_type="Steel Manufacturing",
                    coordinates_lat=21.3234,
                    coordinates_lng=81.5912,
                    risk_score=12,
                    violation_type="none",
                    payment_status=PaymentStatus.PAID,
                    ndvi=0.15,
                    ndbi=0.72,
                ),
                Parcel(
                    id="CG-RPR-SLT-002",
                    khasra_no="143/2",
                    plot_no="A-2",
                    village="Siltara",
                    tehsil="Raipur",
                    district="Raipur",
                    area_hectares=1.2,
                    area_sq_meters=12000,
                    approved_height=10,
                    detected_height=14,
                    approved_usage="Light Industry",
                    current_usage="Textile + Unauthorized Storage",
                    owner_id="user-002",
                    owner_type="individual",
                    industry_type="Textile Mill",
                    coordinates_lat=21.3245,
                    coordinates_lng=81.5925,
                    risk_score=87,
                    violation_type="multiple",
                    payment_status=PaymentStatus.OVERDUE,
                    payment_delay_days=120,
                    ndvi=0.08,
                    ndbi=0.85,
                    vegetation_change=-45,
                ),
                Parcel(
                    id="CG-RPR-SLT-003",
                    khasra_no="144/3",
                    plot_no="A-3",
                    village="Siltara",
                    tehsil="Raipur",
                    district="Raipur",
                    area_hectares=3.0,
                    area_sq_meters=30000,
                    approved_height=12,
                    detected_height=12,
                    approved_usage="Storage",
                    current_usage="Vacant Storage",
                    owner_id="admin-001",
                    owner_type="government",
                    industry_type="Warehouse",
                    coordinates_lat=21.3256,
                    coordinates_lng=81.5938,
                    risk_score=5,
                    violation_type="none",
                    is_underutilized=True,
                    potential_usage="MSME Incubation Center",
                    estimated_value=75000000,
                    monthly_revenue_potential=2500000,
                    ndvi=0.22,
                    ndbi=0.58,
                ),
                Parcel(
                    id="CG-RPR-SLT-004",
                    khasra_no="145/1",
                    plot_no="B-1",
                    village="Siltara",
                    tehsil="Raipur",
                    district="Raipur",
                    area_hectares=1.8,
                    area_sq_meters=18000,
                    approved_height=12,
                    detected_height=18,
                    approved_usage="Manufacturing",
                    current_usage="Manufacturing + Illegal Floor",
                    owner_id="user-002",
                    owner_type="company",
                    industry_type="Auto Components",
                    coordinates_lat=21.3267,
                    coordinates_lng=81.5951,
                    risk_score=95,
                    violation_type="height",
                    payment_status=PaymentStatus.OVERDUE,
                    payment_delay_days=280,
                    ndvi=0.05,
                    ndbi=0.91,
                    vegetation_change=-68,
                ),
            ]
            
            db.add_all(parcels)
            db.commit()
            
            # Create sample alerts
            alerts = [
                Alert(
                    id="ALT-001",
                    parcel_id="CG-RPR-SLT-002",
                    raised_by="officer-001",
                    title="Multiple Violations Detected",
                    description="Height violation (14m vs 10m approved) + unauthorized usage detected",
                    type="multiple",
                    severity=AlertSeverity.CRITICAL,
                    priority=95,
                    financial_impact=2500000,
                ),
                Alert(
                    id="ALT-002",
                    parcel_id="CG-RPR-SLT-004",
                    raised_by="officer-001",
                    title="Illegal Floor Construction",
                    description="Additional unauthorized floor detected, height exceeded by 6m",
                    type="height",
                    severity=AlertSeverity.CRITICAL,
                    status=AlertStatus.APPROVED,
                    priority=98,
                    financial_impact=5000000,
                    approved_by="admin-001",
                ),
            ]
            
            db.add_all(alerts)
            db.commit()
            
            # Create sample cases
            cases = [
                Case(
                    id="CASE-001",
                    parcel_id="CG-RPR-SLT-004",
                    title="Illegal Construction - Mahendra Auto Parts",
                    description="Unauthorized additional floor construction exceeding approved height",
                    status=CaseStatus.IN_PROGRESS,
                    priority="critical",
                    assigned_to="officer-001",
                    created_by="admin-001",
                ),
            ]
            
            db.add_all(cases)
            db.commit()
            
            # Create notifications for admin and officer
            notifications = [
                Notification(
                    user_id="admin-001",
                    alert_id="ALT-001",
                    parcel_id="CG-RPR-SLT-002",
                    title="New Alert Pending Approval",
                    message="Officer Raj has raised a critical alert for Multiple Violations at Plot A-2",
                    type=NotificationType.ALERT,
                ),
                Notification(
                    user_id="admin-001",
                    alert_id="ALT-002",
                    parcel_id="CG-RPR-SLT-004",
                    title="Alert Approved",
                    message="Alert for Illegal Floor Construction has been approved",
                    type=NotificationType.APPROVAL,
                ),
                Notification(
                    user_id="officer-001",
                    case_id="CASE-001",
                    parcel_id="CG-RPR-SLT-004",
                    title="Case Assigned",
                    message="You have been assigned to case: Illegal Construction - Mahendra Auto Parts",
                    type=NotificationType.CASE,
                ),
            ]
            
            db.add_all(notifications)
            db.commit()
            
            print("Database initialized with sample data!")
        else:
            print("Database already initialized!")
    except Exception as e:
        print(f"Error initializing database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
