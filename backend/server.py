from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'take5-safety-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Resend Configuration
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Create the main app
app = FastAPI(title="Digital Take 5 Safety App")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ===================== MODELS =====================

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    company: Optional[str] = ""
    role: Optional[str] = "worker"  # worker or supervisor
    profile_photo: Optional[str] = None  # base64 encoded photo

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    company: Optional[str] = None
    profile_photo: Optional[str] = None

class UserResponse(BaseModel):
    user_id: str
    email: str
    full_name: str
    company: str
    role: str
    profile_photo: Optional[str]
    created_at: str

class WorkplaceCreate(BaseModel):
    name: str
    location: str
    supervisor_emails: List[EmailStr]
    description: Optional[str] = ""

class WorkplaceUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    supervisor_emails: Optional[List[EmailStr]] = None
    description: Optional[str] = None

class WorkplaceResponse(BaseModel):
    workplace_id: str
    name: str
    location: str
    supervisor_emails: List[str]
    description: str
    created_by: str
    created_at: str

class HazardItem(BaseModel):
    description: str
    risk_level: str  # low, medium, high
    control_measure: str

class Take5Create(BaseModel):
    workplace_id: str
    task_description: str
    location_detail: str
    hazards: List[HazardItem]
    overall_risk_rating: str  # low, medium, high
    signature_data: str  # base64 encoded signature image
    photo_data: Optional[str] = None  # base64 encoded photo

class Take5Response(BaseModel):
    take5_id: str
    workplace_id: str
    workplace_name: str
    worker_id: str
    worker_name: str
    worker_email: str
    task_description: str
    location_detail: str
    hazards: List[dict]
    overall_risk_rating: str
    signature_data: str
    photo_data: Optional[str]
    created_at: str
    status: str

# ===================== AUTH HELPERS =====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": expiration
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_supervisor_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(credentials)
    if user.get('role') != 'supervisor':
        raise HTTPException(status_code=403, detail="Supervisor access required")
    return user

# ===================== EMAIL HELPER =====================

async def send_take5_email(take5: dict, workplace: dict, worker: dict):
    """Send Take 5 notification email to supervisors"""
    if not resend.api_key or not workplace.get('supervisor_emails'):
        logger.warning("Email not configured or no supervisor emails")
        return False
    
    hazards_html = ""
    for h in take5.get('hazards', []):
        risk_color = "#10B981" if h['risk_level'] == 'low' else "#F59E0B" if h['risk_level'] == 'medium' else "#EF4444"
        hazards_html += f"""
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;">{h['description']}</td>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;">
                <span style="background-color: {risk_color}; color: white; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; font-size: 12px;">{h['risk_level']}</span>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;">{h['control_measure']}</td>
        </tr>
        """
    
    overall_color = "#10B981" if take5['overall_risk_rating'] == 'low' else "#F59E0B" if take5['overall_risk_rating'] == 'medium' else "#EF4444"
    
    photo_section = ""
    if take5.get('photo_data'):
        photo_section = f"""
        <div style="margin: 20px 0;">
            <h3 style="color: #0F172A; font-size: 16px; margin-bottom: 10px;">Work Area Photo</h3>
            <img src="{take5['photo_data']}" alt="Work Area" style="max-width: 100%; max-height: 400px; border-radius: 8px; border: 1px solid #E2E8F0;" />
        </div>
        """
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Take 5 Safety Report</title>
    </head>
    <body style="font-family: Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="background-color: #0F172A; padding: 24px; text-align: center;">
                <h1 style="color: #F59E0B; margin: 0; font-size: 24px; text-transform: uppercase; letter-spacing: 1px;">Take 5 Safety Report</h1>
            </div>
            
            <div style="padding: 24px;">
                <div style="background-color: #F1F5F9; border-left: 4px solid #F59E0B; padding: 16px; margin-bottom: 20px;">
                    <p style="margin: 0; color: #64748B; font-size: 14px;">Submitted by</p>
                    <p style="margin: 4px 0 0 0; color: #0F172A; font-size: 18px; font-weight: bold;">{worker['full_name']}</p>
                    <p style="margin: 4px 0 0 0; color: #64748B; font-size: 14px;">{worker['email']}</p>
                </div>
                
                <table style="width: 100%; margin-bottom: 20px;">
                    <tr>
                        <td style="padding: 8px 0;">
                            <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Workplace</span><br/>
                            <span style="color: #0F172A; font-weight: 600;">{workplace['name']}</span>
                        </td>
                        <td style="padding: 8px 0;">
                            <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Location</span><br/>
                            <span style="color: #0F172A; font-weight: 600;">{take5['location_detail']}</span>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding: 8px 0;">
                            <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Task Description</span><br/>
                            <span style="color: #0F172A;">{take5['task_description']}</span>
                        </td>
                    </tr>
                    <tr>
                        <td colspan="2" style="padding: 8px 0;">
                            <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Date/Time</span><br/>
                            <span style="color: #0F172A;">{take5['created_at']}</span>
                        </td>
                    </tr>
                </table>
                
                <h3 style="color: #0F172A; font-size: 16px; margin: 20px 0 10px 0; text-transform: uppercase; border-bottom: 2px solid #F59E0B; padding-bottom: 8px;">Hazards Identified</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background-color: #0F172A;">
                            <th style="padding: 12px; text-align: left; color: white; font-size: 12px; text-transform: uppercase;">Hazard</th>
                            <th style="padding: 12px; text-align: left; color: white; font-size: 12px; text-transform: uppercase;">Risk</th>
                            <th style="padding: 12px; text-align: left; color: white; font-size: 12px; text-transform: uppercase;">Control</th>
                        </tr>
                    </thead>
                    <tbody>
                        {hazards_html}
                    </tbody>
                </table>
                
                <div style="margin: 20px 0; padding: 16px; background-color: #F1F5F9; border-radius: 8px;">
                    <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Overall Risk Rating</span><br/>
                    <span style="background-color: {overall_color}; color: white; padding: 6px 16px; border-radius: 4px; text-transform: uppercase; font-weight: bold; display: inline-block; margin-top: 8px;">{take5['overall_risk_rating']}</span>
                </div>
                
                {photo_section}
                
                <div style="margin: 20px 0;">
                    <h3 style="color: #0F172A; font-size: 16px; margin-bottom: 10px;">Worker Signature</h3>
                    <div style="background-color: #F8FAFC; padding: 16px; border-radius: 8px; border: 1px solid #E2E8F0;">
                        <img src="{take5['signature_data']}" alt="Signature" style="max-width: 300px; max-height: 100px;" />
                    </div>
                </div>
            </div>
            
            <div style="background-color: #0F172A; padding: 16px; text-align: center;">
                <p style="color: #64748B; margin: 0; font-size: 12px;">Digital Take 5 Safety System</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    params = {
        "from": SENDER_EMAIL,
        "to": workplace['supervisor_emails'],
        "subject": f"Take 5 Safety Report - {worker['full_name']} - {workplace['name']}",
        "html": html_content
    }
    
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent successfully: {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return False

# ===================== AUTH ROUTES =====================

@api_router.post("/auth/register", response_model=dict)
async def register(user: UserRegister):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "user_id": user_id,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "full_name": user.full_name,
        "company": user.company or "",
        "role": user.role or "worker",
        "profile_photo": user.profile_photo,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_token(user_id, user.email, user_doc['role'])
    
    return {
        "token": token,
        "user": {
            "user_id": user_id,
            "email": user.email,
            "full_name": user.full_name,
            "company": user.company or "",
            "role": user_doc['role'],
            "profile_photo": user.profile_photo
        }
    }

@api_router.post("/auth/login", response_model=dict)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['user_id'], user['email'], user.get('role', 'worker'))
    
    return {
        "token": token,
        "user": {
            "user_id": user['user_id'],
            "email": user['email'],
            "full_name": user['full_name'],
            "company": user.get('company', ''),
            "role": user.get('role', 'worker'),
            "profile_photo": user.get('profile_photo')
        }
    }

@api_router.get("/auth/me", response_model=dict)
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "user_id": current_user['user_id'],
        "email": current_user['email'],
        "full_name": current_user['full_name'],
        "company": current_user.get('company', ''),
        "role": current_user.get('role', 'worker'),
        "profile_photo": current_user.get('profile_photo')
    }

@api_router.put("/auth/profile", response_model=dict)
async def update_profile(update: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if update_data:
        await db.users.update_one({"user_id": current_user['user_id']}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"user_id": current_user['user_id']}, {"_id": 0})
    return {
        "user_id": updated_user['user_id'],
        "email": updated_user['email'],
        "full_name": updated_user['full_name'],
        "company": updated_user.get('company', ''),
        "role": updated_user.get('role', 'worker'),
        "profile_photo": updated_user.get('profile_photo')
    }

# ===================== WORKPLACE ROUTES =====================

@api_router.post("/workplaces", response_model=WorkplaceResponse)
async def create_workplace(workplace: WorkplaceCreate, current_user: dict = Depends(get_current_user)):
    workplace_id = str(uuid.uuid4())
    workplace_doc = {
        "workplace_id": workplace_id,
        "name": workplace.name,
        "location": workplace.location,
        "supervisor_emails": [str(e) for e in workplace.supervisor_emails],
        "description": workplace.description or "",
        "created_by": current_user['user_id'],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.workplaces.insert_one(workplace_doc)
    
    return WorkplaceResponse(**workplace_doc)

@api_router.get("/workplaces", response_model=List[WorkplaceResponse])
async def list_workplaces(current_user: dict = Depends(get_current_user)):
    workplaces = await db.workplaces.find({}, {"_id": 0}).to_list(1000)
    return [WorkplaceResponse(**w) for w in workplaces]

@api_router.get("/workplaces/{workplace_id}", response_model=WorkplaceResponse)
async def get_workplace(workplace_id: str, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    return WorkplaceResponse(**workplace)

@api_router.put("/workplaces/{workplace_id}", response_model=WorkplaceResponse)
async def update_workplace(workplace_id: str, update: WorkplaceUpdate, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if 'supervisor_emails' in update_data:
        update_data['supervisor_emails'] = [str(e) for e in update_data['supervisor_emails']]
    
    if update_data:
        await db.workplaces.update_one({"workplace_id": workplace_id}, {"$set": update_data})
    
    updated = await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})
    return WorkplaceResponse(**updated)

@api_router.delete("/workplaces/{workplace_id}")
async def delete_workplace(workplace_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.workplaces.delete_one({"workplace_id": workplace_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Workplace not found")
    return {"message": "Workplace deleted successfully"}

# ===================== TAKE 5 ROUTES =====================

@api_router.post("/take5", response_model=Take5Response)
async def create_take5(take5: Take5Create, current_user: dict = Depends(get_current_user)):
    # Get workplace info
    workplace = await db.workplaces.find_one({"workplace_id": take5.workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    take5_id = str(uuid.uuid4())
    take5_doc = {
        "take5_id": take5_id,
        "workplace_id": take5.workplace_id,
        "workplace_name": workplace['name'],
        "worker_id": current_user['user_id'],
        "worker_name": current_user['full_name'],
        "worker_email": current_user['email'],
        "task_description": take5.task_description,
        "location_detail": take5.location_detail,
        "hazards": [h.model_dump() for h in take5.hazards],
        "overall_risk_rating": take5.overall_risk_rating,
        "signature_data": take5.signature_data,
        "photo_data": take5.photo_data,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "submitted"
    }
    
    await db.take5s.insert_one(take5_doc)
    
    # Send email to supervisors
    await send_take5_email(take5_doc, workplace, current_user)
    
    return Take5Response(**take5_doc)

@api_router.get("/take5", response_model=List[Take5Response])
async def list_take5s(
    workplace_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if workplace_id:
        query["workplace_id"] = workplace_id
    
    take5s = await db.take5s.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Take5Response(**t) for t in take5s]

@api_router.get("/take5/my", response_model=List[Take5Response])
async def list_my_take5s(current_user: dict = Depends(get_current_user)):
    take5s = await db.take5s.find({"worker_id": current_user['user_id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return [Take5Response(**t) for t in take5s]

@api_router.get("/take5/{take5_id}", response_model=Take5Response)
async def get_take5(take5_id: str, current_user: dict = Depends(get_current_user)):
    take5 = await db.take5s.find_one({"take5_id": take5_id}, {"_id": 0})
    if not take5:
        raise HTTPException(status_code=404, detail="Take 5 not found")
    return Take5Response(**take5)

# ===================== STATS ROUTES =====================

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Get total Take 5s
    total_take5s = await db.take5s.count_documents({})
    my_take5s = await db.take5s.count_documents({"worker_id": current_user['user_id']})
    
    # Get today's Take 5s
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_take5s = await db.take5s.count_documents({"created_at": {"$gte": today_start}})
    
    # Get risk distribution
    high_risk = await db.take5s.count_documents({"overall_risk_rating": "high"})
    medium_risk = await db.take5s.count_documents({"overall_risk_rating": "medium"})
    low_risk = await db.take5s.count_documents({"overall_risk_rating": "low"})
    
    # Get workplace count
    workplace_count = await db.workplaces.count_documents({})
    
    return {
        "total_take5s": total_take5s,
        "my_take5s": my_take5s,
        "today_take5s": today_take5s,
        "workplace_count": workplace_count,
        "risk_distribution": {
            "high": high_risk,
            "medium": medium_risk,
            "low": low_risk
        }
    }

# ===================== SUPERVISOR ROUTES =====================

@api_router.get("/supervisor/workplaces")
async def get_supervisor_workplaces(current_user: dict = Depends(get_current_user)):
    """Get workplaces where current user's email is in supervisor_emails"""
    user_email = current_user['email']
    workplaces = await db.workplaces.find(
        {"supervisor_emails": user_email},
        {"_id": 0}
    ).to_list(1000)
    return workplaces

@api_router.get("/supervisor/employees")
async def get_supervised_employees(current_user: dict = Depends(get_current_user)):
    """Get all employees who have submitted Take 5s to workplaces supervised by current user"""
    user_email = current_user['email']
    
    # Get workplaces supervised by this user
    workplaces = await db.workplaces.find(
        {"supervisor_emails": user_email},
        {"_id": 0, "workplace_id": 1}
    ).to_list(1000)
    
    workplace_ids = [w['workplace_id'] for w in workplaces]
    
    if not workplace_ids:
        return []
    
    # Get unique workers from Take 5s in those workplaces
    pipeline = [
        {"$match": {"workplace_id": {"$in": workplace_ids}}},
        {"$group": {
            "_id": "$worker_id",
            "worker_name": {"$first": "$worker_name"},
            "worker_email": {"$first": "$worker_email"},
            "total_take5s": {"$sum": 1},
            "last_take5": {"$max": "$created_at"}
        }},
        {"$sort": {"worker_name": 1}}
    ]
    
    employees = await db.take5s.aggregate(pipeline).to_list(1000)
    
    # Get profile photos for each employee
    for emp in employees:
        user = await db.users.find_one({"user_id": emp['_id']}, {"_id": 0, "profile_photo": 1})
        emp['user_id'] = emp['_id']
        emp['profile_photo'] = user.get('profile_photo') if user else None
        del emp['_id']
    
    return employees

@api_router.get("/supervisor/employee/{worker_id}/stats")
async def get_employee_stats(worker_id: str, current_user: dict = Depends(get_current_user)):
    """Get detailed stats for a specific employee"""
    now = datetime.now(timezone.utc)
    
    # Time ranges
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    year_start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    # Get counts for each period
    today_count = await db.take5s.count_documents({
        "worker_id": worker_id,
        "created_at": {"$gte": today_start}
    })
    
    week_count = await db.take5s.count_documents({
        "worker_id": worker_id,
        "created_at": {"$gte": week_start}
    })
    
    month_count = await db.take5s.count_documents({
        "worker_id": worker_id,
        "created_at": {"$gte": month_start}
    })
    
    year_count = await db.take5s.count_documents({
        "worker_id": worker_id,
        "created_at": {"$gte": year_start}
    })
    
    total_count = await db.take5s.count_documents({"worker_id": worker_id})
    
    # Risk distribution
    high_risk = await db.take5s.count_documents({"worker_id": worker_id, "overall_risk_rating": "high"})
    medium_risk = await db.take5s.count_documents({"worker_id": worker_id, "overall_risk_rating": "medium"})
    low_risk = await db.take5s.count_documents({"worker_id": worker_id, "overall_risk_rating": "low"})
    
    # Get worker info
    worker = await db.users.find_one({"user_id": worker_id}, {"_id": 0})
    
    return {
        "worker": {
            "user_id": worker['user_id'] if worker else worker_id,
            "full_name": worker['full_name'] if worker else "Unknown",
            "email": worker['email'] if worker else "",
            "profile_photo": worker.get('profile_photo') if worker else None
        },
        "stats": {
            "today": today_count,
            "this_week": week_count,
            "this_month": month_count,
            "this_year": year_count,
            "all_time": total_count
        },
        "risk_distribution": {
            "high": high_risk,
            "medium": medium_risk,
            "low": low_risk
        }
    }

@api_router.get("/supervisor/employee/{worker_id}/take5s")
async def get_employee_take5s(
    worker_id: str,
    period: Optional[str] = None,  # today, week, month, year, all
    current_user: dict = Depends(get_current_user)
):
    """Get all Take 5s for a specific employee"""
    now = datetime.now(timezone.utc)
    query = {"worker_id": worker_id}
    
    if period == "today":
        query["created_at"] = {"$gte": now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()}
    elif period == "week":
        week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
        query["created_at"] = {"$gte": week_start.isoformat()}
    elif period == "month":
        query["created_at"] = {"$gte": now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()}
    elif period == "year":
        query["created_at"] = {"$gte": now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()}
    
    take5s = await db.take5s.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return take5s

@api_router.get("/supervisor/stats/overview")
async def get_supervisor_overview(current_user: dict = Depends(get_current_user)):
    """Get overview stats for all supervised workplaces"""
    user_email = current_user['email']
    now = datetime.now(timezone.utc)
    
    # Get workplaces supervised by this user
    workplaces = await db.workplaces.find(
        {"supervisor_emails": user_email},
        {"_id": 0}
    ).to_list(1000)
    
    workplace_ids = [w['workplace_id'] for w in workplaces]
    
    if not workplace_ids:
        return {
            "workplaces": [],
            "total_employees": 0,
            "total_take5s": 0,
            "today_take5s": 0,
            "risk_distribution": {"high": 0, "medium": 0, "low": 0}
        }
    
    base_query = {"workplace_id": {"$in": workplace_ids}}
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    # Counts
    total_take5s = await db.take5s.count_documents(base_query)
    today_take5s = await db.take5s.count_documents({**base_query, "created_at": {"$gte": today_start}})
    
    # Unique employees
    employees_pipeline = [
        {"$match": base_query},
        {"$group": {"_id": "$worker_id"}}
    ]
    unique_employees = await db.take5s.aggregate(employees_pipeline).to_list(1000)
    
    # Risk distribution
    high_risk = await db.take5s.count_documents({**base_query, "overall_risk_rating": "high"})
    medium_risk = await db.take5s.count_documents({**base_query, "overall_risk_rating": "medium"})
    low_risk = await db.take5s.count_documents({**base_query, "overall_risk_rating": "low"})
    
    return {
        "workplaces": workplaces,
        "total_employees": len(unique_employees),
        "total_take5s": total_take5s,
        "today_take5s": today_take5s,
        "risk_distribution": {
            "high": high_risk,
            "medium": medium_risk,
            "low": low_risk
        }
    }

@api_router.get("/supervisor/live")
async def get_live_data(current_user: dict = Depends(get_current_user)):
    """Get live data for supervisor dashboard - today's Take 5s with employee details"""
    user_email = current_user['email']
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    # Get workplaces supervised by this user
    workplaces = await db.workplaces.find(
        {"supervisor_emails": user_email},
        {"_id": 0, "workplace_id": 1, "name": 1}
    ).to_list(1000)
    
    workplace_ids = [w['workplace_id'] for w in workplaces]
    workplace_map = {w['workplace_id']: w['name'] for w in workplaces}
    
    if not workplace_ids:
        return {"today_take5s": [], "employee_stats": []}
    
    # Today's Take 5s
    today_take5s = await db.take5s.find(
        {"workplace_id": {"$in": workplace_ids}, "created_at": {"$gte": today_start}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    # Employee stats for today
    pipeline = [
        {"$match": {"workplace_id": {"$in": workplace_ids}, "created_at": {"$gte": today_start}}},
        {"$group": {
            "_id": "$worker_id",
            "worker_name": {"$first": "$worker_name"},
            "worker_email": {"$first": "$worker_email"},
            "today_count": {"$sum": 1},
            "last_take5_time": {"$max": "$created_at"}
        }},
        {"$sort": {"today_count": -1}}
    ]
    
    employee_stats = await db.take5s.aggregate(pipeline).to_list(100)
    
    for emp in employee_stats:
        user = await db.users.find_one({"user_id": emp['_id']}, {"_id": 0, "profile_photo": 1})
        emp['user_id'] = emp['_id']
        emp['profile_photo'] = user.get('profile_photo') if user else None
        del emp['_id']
    
    return {
        "today_take5s": today_take5s,
        "employee_stats": employee_stats
    }

@api_router.get("/")
async def root():
    return {"message": "Digital Take 5 Safety API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
