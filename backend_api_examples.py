"""
FastAPI Backend - Verification System Example
Database: PostgreSQL with SQLAlchemy
Authentication: JWT
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthCredentials
from pydantic import BaseModel, EmailStr
from sqlalchemy import Column, String, Boolean, DateTime, Enum
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum
import jwt
from typing import List, Optional

app = FastAPI()
security = HTTPBearer()
Base = declarative_base()

# ════════════════════════════════════════════════════════════════════════════
# DATABASE MODELS
# ════════════════════════════════════════════════════════════════════════════

class UserRole(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"

class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class User(Base):
    """User model with verification fields"""
    __tablename__ = "users"
    
    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    name = Column(String)
    role = Column(String)  # patient, doctor, admin
    is_verified = Column(Boolean, default=False)  # Main verification flag
    verification_status = Column(String, default="pending")  # pending, approved, rejected
    verified_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Doctor(Base):
    """Extended doctor information"""
    __tablename__ = "doctors"
    
    id = Column(String, primary_key=True)
    user_id = Column(String, unique=True)
    specialty = Column(String)
    experience_years = Column(int)
    degree = Column(String)
    registration_number = Column(String, unique=True)
    hospital = Column(String)
    bio = Column(String)
    verification_documents = Column(String)  # JSON: {degree_cert, license, id_proof}
    created_at = Column(DateTime, default=datetime.utcnow)

# ════════════════════════════════════════════════════════════════════════════
# REQUEST/RESPONSE SCHEMAS
# ════════════════════════════════════════════════════════════════════════════

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str  # "patient" or "doctor"
    # For doctors:
    specialty: Optional[str] = None
    experience_years: Optional[int] = None
    degree: Optional[str] = None
    registration_number: Optional[str] = None
    hospital: Optional[str] = None

class RegisterResponse(BaseModel):
    id: str
    email: str
    name: str
    is_verified: bool
    verification_status: str
    message: str = "Account created. Awaiting admin verification."

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: str  # "patient" or "doctor" or "admin"

class LoginResponse(BaseModel):
    access_token: str
    user_id: str
    email: str
    name: str
    role: str
    is_verified: bool
    verification_status: str

class UserVerificationResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    is_verified: bool
    verification_status: str
    created_at: datetime

class VerifyUserRequest(BaseModel):
    status: str  # "approved" or "rejected"
    reason: Optional[str] = None

class DashboardStatsResponse(BaseModel):
    total_patients: int
    total_doctors: int
    pending_patients: int
    pending_doctors: int
    approved_patients: int
    approved_doctors: int
    active_consultations: int

# ════════════════════════════════════════════════════════════════════════════
# API ENDPOINTS
# ════════════════════════════════════════════════════════════════════════════

@app.post("/api/auth/register", response_model=RegisterResponse)
async def register(req: RegisterRequest):
    """
    Register a new patient or doctor
    - Default: is_verified=False, status="pending"
    - User cannot login until admin verifies
    """
    # Check if email exists
    # Hash password
    # Create user with is_verified=False
    
    user = User(
        email=req.email,
        name=req.name,
        role=req.role,
        is_verified=False,
        verification_status="pending",
        password_hash=hash_password(req.password),
    )
    
    # If doctor, create extended doctor record
    if req.role == "doctor":
        doctor = Doctor(
            user_id=user.id,
            specialty=req.specialty,
            experience_years=req.experience_years,
            degree=req.degree,
            registration_number=req.registration_number,
            hospital=req.hospital,
        )
        db.add(doctor)
    
    db.add(user)
    db.commit()
    
    return RegisterResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        is_verified=False,
        verification_status="pending",
    )

@app.post("/api/auth/login", response_model=LoginResponse)
async def login(req: LoginRequest):
    """
    Login endpoint with verification check
    - If not verified: return error
    - If rejected: return error with different message
    """
    user = db.query(User).filter(
        User.email == req.email, 
        User.role == req.role
    ).first()
    
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # ❌ BLOCK LOGIN IF NOT VERIFIED
    if not user.is_verified:
        if user.verification_status == "rejected":
            raise HTTPException(
                status_code=403,
                detail="Your account has been rejected by admin"
            )
        else:
            raise HTTPException(
                status_code=403,
                detail="Your account is pending admin verification. Please try again later."
            )
    
    # ✅ Generate JWT token
    token = create_jwt_token(user_id=user.id, email=user.email, role=user.role)
    
    return LoginResponse(
        access_token=token,
        user_id=user.id,
        email=user.email,
        name=user.name,
        role=user.role,
        is_verified=user.is_verified,
        verification_status=user.verification_status,
    )

# ════════════════════════════════════════════════════════════════════════════
# ADMIN ENDPOINTS
# ════════════════════════════════════════════════════════════════════════════

@app.get("/api/admin/patients", response_model=List[UserVerificationResponse])
async def get_patients(
    status: Optional[str] = None,
    current_user = Depends(get_current_admin_user)
):
    """Get all patients with optional status filter"""
    query = db.query(User).filter(User.role == "patient")
    
    if status:
        query = query.filter(User.verification_status == status)
    
    return query.all()

@app.get("/api/admin/doctors", response_model=List[UserVerificationResponse])
async def get_doctors(
    status: Optional[str] = None,
    current_user = Depends(get_current_admin_user)
):
    """Get all doctors with optional status filter"""
    query = db.query(User).filter(User.role == "doctor")
    
    if status:
        query = query.filter(User.verification_status == status)
    
    return query.all()

@app.put("/api/admin/verify-user/{user_id}")
async def verify_user(
    user_id: str,
    req: VerifyUserRequest,
    current_user = Depends(get_current_admin_user)
):
    """
    Admin verification endpoint
    - Approve: is_verified=True, status="approved"
    - Reject: is_verified=False, status="rejected"
    """
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if req.status == "approved":
        user.is_verified = True
        user.verification_status = "approved"
        user.verified_at = datetime.utcnow()
        message = "User approved"
    elif req.status == "rejected":
        user.is_verified = False
        user.verification_status = "rejected"
        message = "User rejected"
    else:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    user.updated_at = datetime.utcnow()
    db.commit()
    
    return {
        "message": message,
        "user_id": user.id,
        "status": user.verification_status,
        "is_verified": user.is_verified,
    }

@app.get("/api/admin/dashboard-stats", response_model=DashboardStatsResponse)
async def get_dashboard_stats(current_user = Depends(get_current_admin_user)):
    """Get admin dashboard statistics"""
    total_patients = db.query(User).filter(User.role == "patient").count()
    total_doctors = db.query(User).filter(User.role == "doctor").count()
    
    pending_patients = db.query(User).filter(
        User.role == "patient",
        User.verification_status == "pending"
    ).count()
    
    pending_doctors = db.query(User).filter(
        User.role == "doctor",
        User.verification_status == "pending"
    ).count()
    
    approved_patients = db.query(User).filter(
        User.role == "patient",
        User.verification_status == "approved"
    ).count()
    
    approved_doctors = db.query(User).filter(
        User.role == "doctor",
        User.verification_status == "approved"
    ).count()
    
    # Active consultations count (placeholder)
    active_consultations = 0
    
    return DashboardStatsResponse(
        total_patients=total_patients,
        total_doctors=total_doctors,
        pending_patients=pending_patients,
        pending_doctors=pending_doctors,
        approved_patients=approved_patients,
        approved_doctors=approved_doctors,
        active_consultations=active_consultations,
    )

# ════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS (Implementation sketches)
# ════════════════════════════════════════════════════════════════════════════

def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password"""
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return pwd_context.verify(plain_password, hashed_password)

def create_jwt_token(user_id: str, email: str, role: str) -> str:
    """Create JWT token"""
    from datetime import timedelta
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(days=7),
    }
    return jwt.encode(payload, "YOUR_SECRET_KEY", algorithm="HS256")

def get_current_admin_user(credentials: HTTPAuthCredentials = Depends(security)):
    """Verify JWT token and check if user is admin"""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, "YOUR_SECRET_KEY", algorithms=["HS256"])
        if payload.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Admin access required")
        return payload
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ════════════════════════════════════════════════════════════════════════════
# REQUIREMENTS
# ════════════════════════════════════════════════════════════════════════════
"""
pip install fastapi uvicorn sqlalchemy psycopg2-binary pydantic python-multipart
pip install passlib bcrypt python-jose
pip install email-validator

Run: uvicorn main:app --reload
"""
