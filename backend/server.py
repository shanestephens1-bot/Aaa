from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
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
import io
import random
import string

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

# Shift definitions (Australian mining standard)
SHIFTS = {
    "day": {"start": 6, "end": 14, "label": "Day Shift (6AM-2PM)"},
    "afternoon": {"start": 14, "end": 22, "label": "Afternoon Shift (2PM-10PM)"},
    "night": {"start": 22, "end": 6, "label": "Night Shift (10PM-6AM)"}
}

# PPE Options
PPE_OPTIONS = [
    {"id": "hard_hat", "label": "Hard Hat", "icon": "hard-hat"},
    {"id": "safety_glasses", "label": "Safety Glasses", "icon": "glasses"},
    {"id": "hi_vis", "label": "Hi-Vis Vest", "icon": "shirt"},
    {"id": "steel_caps", "label": "Steel Cap Boots", "icon": "boot"},
    {"id": "gloves", "label": "Safety Gloves", "icon": "hand"},
    {"id": "ear_protection", "label": "Ear Protection", "icon": "ear"},
    {"id": "dust_mask", "label": "Dust Mask", "icon": "mask"},
    {"id": "respirator", "label": "Respirator", "icon": "wind"},
    {"id": "fall_harness", "label": "Fall Harness", "icon": "link"},
    {"id": "face_shield", "label": "Face Shield", "icon": "shield"}
]

# Common hazard templates by industry
HAZARD_TEMPLATES = {
    "mining": [
        {"description": "Ground instability/fall of ground", "risk_level": "high", "control_measure": "Check ground conditions, install support as needed"},
        {"description": "Moving machinery/vehicles", "risk_level": "high", "control_measure": "Maintain safe distance, use spotter, wear hi-vis"},
        {"description": "Dust/airborne particles", "risk_level": "medium", "control_measure": "Wear appropriate respirator, dust suppression"},
        {"description": "Noise exposure", "risk_level": "medium", "control_measure": "Wear ear protection in designated areas"},
        {"description": "Manual handling/lifting", "risk_level": "medium", "control_measure": "Use correct lifting technique, mechanical aids"},
        {"description": "Electrical hazards", "risk_level": "high", "control_measure": "Isolate before work, check for underground services"},
        {"description": "Confined spaces", "risk_level": "high", "control_measure": "Gas testing, ventilation, rescue plan in place"},
        {"description": "Working at heights", "risk_level": "high", "control_measure": "Fall protection, harness inspection, exclusion zones"}
    ],
    "construction": [
        {"description": "Falls from height", "risk_level": "high", "control_measure": "Guardrails, harness, scaffold inspection"},
        {"description": "Struck by objects", "risk_level": "high", "control_measure": "Hard hat, exclusion zones, secure materials"},
        {"description": "Electrical contact", "risk_level": "high", "control_measure": "Locate services, isolation, qualified personnel"},
        {"description": "Trenching/excavation collapse", "risk_level": "high", "control_measure": "Shoring, benching, safe access/egress"}
    ],
    "oil_gas": [
        {"description": "Hydrocarbon release/fire", "risk_level": "high", "control_measure": "Gas monitoring, hot work permits, fire watch"},
        {"description": "H2S exposure", "risk_level": "high", "control_measure": "Personal H2S monitor, wind direction awareness"},
        {"description": "Pressure release", "risk_level": "high", "control_measure": "Verify isolation, bleed down, energy isolation"}
    ],
    "general": [
        {"description": "Slip/trip hazards", "risk_level": "low", "control_measure": "Good housekeeping, appropriate footwear"},
        {"description": "Weather conditions", "risk_level": "medium", "control_measure": "Monitor conditions, hydration, sun protection"},
        {"description": "Fatigue", "risk_level": "medium", "control_measure": "Adequate rest, rotate tasks, hydration"}
    ]
}

# Weather conditions
WEATHER_OPTIONS = ["clear", "cloudy", "rain", "storm", "windy", "hot", "cold", "dust", "fog"]

# Australian Mining Risk Matrix (5x5)
RISK_MATRIX = {
    "likelihood": [
        {"id": 1, "label": "Rare", "description": "May occur only in exceptional circumstances"},
        {"id": 2, "label": "Unlikely", "description": "Could occur at some time but not expected"},
        {"id": 3, "label": "Possible", "description": "Might occur at some time"},
        {"id": 4, "label": "Likely", "description": "Will probably occur in most circumstances"},
        {"id": 5, "label": "Almost Certain", "description": "Expected to occur in most circumstances"}
    ],
    "consequence": [
        {"id": 1, "label": "Insignificant", "description": "No injury, low financial loss"},
        {"id": 2, "label": "Minor", "description": "First aid treatment, medium financial loss"},
        {"id": 3, "label": "Moderate", "description": "Medical treatment required, high financial loss"},
        {"id": 4, "label": "Major", "description": "Extensive injuries, major financial loss"},
        {"id": 5, "label": "Catastrophic", "description": "Death or permanent disability, huge financial loss"}
    ],
    "matrix": [
        # Consequence:  1(Insig)  2(Minor)  3(Mod)   4(Major)  5(Cata)
        # Likelihood 1 (Rare)
        ["low", "low", "low", "medium", "medium"],
        # Likelihood 2 (Unlikely)
        ["low", "low", "medium", "medium", "high"],
        # Likelihood 3 (Possible)
        ["low", "medium", "medium", "high", "high"],
        # Likelihood 4 (Likely)
        ["medium", "medium", "high", "high", "extreme"],
        # Likelihood 5 (Almost Certain)
        ["medium", "high", "high", "extreme", "extreme"]
    ],
    "risk_levels": {
        "low": {"color": "#10B981", "action": "Manage by routine procedures"},
        "medium": {"color": "#F59E0B", "action": "Management attention needed, specify responsibility"},
        "high": {"color": "#EF4444", "action": "Senior management attention needed"},
        "extreme": {"color": "#7C3AED", "action": "Immediate action required, do not proceed"}
    }
}

def generate_join_code():
    """Generate a unique 6-character workplace join code"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

app = FastAPI(title="Safe 5 - Digital Safety Management")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===================== MODELS =====================

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    company: Optional[str] = ""
    role: Optional[str] = "worker"
    profile_photo: Optional[str] = None
    employee_id: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    company: Optional[str] = None
    profile_photo: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    emergency_phone: Optional[str] = None
    saved_signature: Optional[str] = None  # Base64 encoded signature for quick signing

class ChangePassword(BaseModel):
    current_password: str
    new_password: str

class WorkplaceCreate(BaseModel):
    name: str
    location: str
    supervisor_emails: List[EmailStr]
    description: Optional[str] = ""
    industry_type: Optional[str] = "mining"
    emergency_number: Optional[str] = ""

class WorkplaceUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    supervisor_emails: Optional[List[EmailStr]] = None
    description: Optional[str] = None
    industry_type: Optional[str] = None
    emergency_number: Optional[str] = None

class WorkplaceJoin(BaseModel):
    join_code: str

class HazardItem(BaseModel):
    description: str
    risk_level: str
    control_measure: str

class Take5Create(BaseModel):
    workplace_id: str
    task_description: str
    location_detail: str
    hazards: List[HazardItem]
    overall_risk_rating: str
    risk_matrix_selection: Optional[dict] = None  # {likelihood: int, consequence: int, risk_level: str}
    signature_data: str
    photo_data: Optional[str] = None
    weather_conditions: Optional[List[str]] = []
    ppe_worn: Optional[List[str]] = []
    shift: Optional[str] = None
    crew_name: Optional[str] = None
    fit_for_work: Optional[bool] = True
    additional_notes: Optional[str] = None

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
    weather_conditions: Optional[List[str]]
    ppe_worn: Optional[List[str]]
    shift: Optional[str]
    crew_name: Optional[str]
    fit_for_work: Optional[bool]
    additional_notes: Optional[str]
    created_at: str
    status: str

# Pre-Start Vehicle Types
VEHICLE_TYPES = {
    "light_vehicle": {"label": "Light Vehicle (Ute/4WD)", "category": "light"},
    "forklift": {"label": "Forklift", "category": "forklift"},
    "truck": {"label": "Truck/Haul Truck", "category": "heavy"},
    "telehandler": {"label": "Telehandler", "category": "heavy"},
    "excavator": {"label": "Excavator", "category": "heavy"},
    "loader": {"label": "Loader (Front End/Skid Steer)", "category": "heavy"},
    "crane": {"label": "Crane (Mobile/Tower)", "category": "crane"},
    "grader": {"label": "Grader", "category": "heavy"},
    "dozer": {"label": "Dozer/Bulldozer", "category": "heavy"},
    "roller": {"label": "Roller/Compactor", "category": "heavy"},
    "water_cart": {"label": "Water Cart", "category": "heavy"},
    "service_truck": {"label": "Service Truck", "category": "heavy"},
    "bus": {"label": "Bus/Personnel Carrier", "category": "light"},
    "elevated_work_platform": {"label": "EWP/Scissor Lift/Boom Lift", "category": "ewp"},
    "drill_rig": {"label": "Drill Rig", "category": "drilling"},
    "generator": {"label": "Generator/Compressor", "category": "equipment"},
    "pump": {"label": "Pump/Dewatering", "category": "equipment"},
    "welder": {"label": "Welder/Welding Equipment", "category": "equipment"}
}

# Pre-Start Checklist Items by Vehicle Category
PRESTART_CHECKLISTS = {
    "light": [
        {"id": "lights", "label": "Lights (head, tail, indicators, hazards)"},
        {"id": "tyres", "label": "Tyres (condition, pressure, wear)"},
        {"id": "brakes", "label": "Brakes (service, park brake)"},
        {"id": "steering", "label": "Steering (condition, play)"},
        {"id": "mirrors", "label": "Mirrors (condition, adjustment)"},
        {"id": "windscreen", "label": "Windscreen (cracks, wipers, washer)"},
        {"id": "seatbelts", "label": "Seatbelts (condition, operation)"},
        {"id": "horn", "label": "Horn (operation)"},
        {"id": "fluids", "label": "Fluids (oil, coolant, fuel)"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher (present, tagged)"},
        {"id": "first_aid", "label": "First Aid Kit"},
        {"id": "uhf_radio", "label": "UHF Radio (operation)"},
        {"id": "reverse_alarm", "label": "Reverse Alarm/Camera"},
        {"id": "body_damage", "label": "Body Condition (no damage)"},
        {"id": "leaks", "label": "No Fluid Leaks"}
    ],
    "forklift": [
        {"id": "forks", "label": "Forks (condition, wear, cracks)"},
        {"id": "mast", "label": "Mast (lift, tilt, side shift)"},
        {"id": "chains", "label": "Chains (condition, lubrication)"},
        {"id": "hydraulics", "label": "Hydraulics (leaks, operation)"},
        {"id": "tyres", "label": "Tyres/Wheels (condition)"},
        {"id": "brakes", "label": "Brakes (service, park)"},
        {"id": "steering", "label": "Steering (condition)"},
        {"id": "lights", "label": "Lights (head, tail, beacon)"},
        {"id": "horn", "label": "Horn/Alarm"},
        {"id": "seatbelt", "label": "Seatbelt/Restraint"},
        {"id": "overhead_guard", "label": "Overhead Guard (condition)"},
        {"id": "load_backrest", "label": "Load Backrest"},
        {"id": "fluids", "label": "Fluids (oil, hydraulic, fuel/LPG)"},
        {"id": "battery", "label": "Battery (charge, terminals)"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher"}
    ],
    "heavy": [
        {"id": "walkaround", "label": "Walk-around Inspection Complete"},
        {"id": "lights", "label": "Lights (head, tail, work, beacon)"},
        {"id": "tyres_tracks", "label": "Tyres/Tracks (condition, pressure)"},
        {"id": "brakes", "label": "Brakes (service, park, retarder)"},
        {"id": "steering", "label": "Steering (condition, play)"},
        {"id": "mirrors_cameras", "label": "Mirrors/Cameras (all working)"},
        {"id": "windscreen", "label": "Windscreen/Windows (clean, no cracks)"},
        {"id": "wipers", "label": "Wipers/Washers"},
        {"id": "horn_alarms", "label": "Horn/Alarms (reverse, travel)"},
        {"id": "seatbelt", "label": "Seatbelt"},
        {"id": "guards", "label": "Guards (in place, secure)"},
        {"id": "hydraulics", "label": "Hydraulics (leaks, operation)"},
        {"id": "engine", "label": "Engine (oil, coolant, belts)"},
        {"id": "fuel", "label": "Fuel Level"},
        {"id": "fire_suppression", "label": "Fire Suppression System"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher (tagged)"},
        {"id": "isolation", "label": "Isolation Points Identified"},
        {"id": "access_egress", "label": "Access/Egress (3-point contact)"},
        {"id": "cabin", "label": "Cabin (clean, no loose items)"},
        {"id": "comms", "label": "Communications (radio, phone)"}
    ],
    "crane": [
        {"id": "load_charts", "label": "Load Charts (present, legible)"},
        {"id": "wire_rope", "label": "Wire Rope (condition, lubrication)"},
        {"id": "hooks", "label": "Hooks/Blocks (condition, safety catch)"},
        {"id": "boom", "label": "Boom (condition, pins, locking)"},
        {"id": "outriggers", "label": "Outriggers/Stabilizers"},
        {"id": "hydraulics", "label": "Hydraulics (leaks, operation)"},
        {"id": "slew_ring", "label": "Slew Ring (condition)"},
        {"id": "lights_alarms", "label": "Lights/Alarms"},
        {"id": "lmi", "label": "LMI/RCI System (calibrated)"},
        {"id": "emergency_stop", "label": "Emergency Stop (operational)"},
        {"id": "cabin_controls", "label": "Cabin/Controls (condition)"},
        {"id": "documentation", "label": "Documentation (log book, certs)"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher"}
    ],
    "ewp": [
        {"id": "platform", "label": "Platform (condition, guardrails)"},
        {"id": "controls", "label": "Controls (ground & platform)"},
        {"id": "emergency_lower", "label": "Emergency Lowering System"},
        {"id": "hydraulics", "label": "Hydraulics (leaks, operation)"},
        {"id": "tyres_outriggers", "label": "Tyres/Outriggers (condition)"},
        {"id": "brakes", "label": "Brakes (service, park)"},
        {"id": "steering", "label": "Steering"},
        {"id": "lights_alarms", "label": "Lights/Alarms (beacon, travel)"},
        {"id": "lanyard_points", "label": "Lanyard Anchor Points"},
        {"id": "load_capacity", "label": "Load Capacity Plate"},
        {"id": "battery", "label": "Battery (charge level)"},
        {"id": "documentation", "label": "Documentation (log book)"}
    ],
    "drilling": [
        {"id": "mast", "label": "Mast/Derrick (condition, pins)"},
        {"id": "rotary_head", "label": "Rotary Head (condition)"},
        {"id": "drill_rods", "label": "Drill Rods (condition, threads)"},
        {"id": "hydraulics", "label": "Hydraulics (leaks, operation)"},
        {"id": "compressor", "label": "Compressor (oil, belts)"},
        {"id": "dust_suppression", "label": "Dust Suppression System"},
        {"id": "guards", "label": "Guards (all in place)"},
        {"id": "emergency_stop", "label": "Emergency Stops"},
        {"id": "lights_alarms", "label": "Lights/Alarms"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher"},
        {"id": "cabin", "label": "Cabin/Controls"}
    ],
    "equipment": [
        {"id": "general_condition", "label": "General Condition"},
        {"id": "guards", "label": "Guards (in place)"},
        {"id": "emergency_stop", "label": "Emergency Stop"},
        {"id": "fuel_oil", "label": "Fuel/Oil Levels"},
        {"id": "belts_hoses", "label": "Belts/Hoses (condition)"},
        {"id": "connections", "label": "Connections (secure, no leaks)"},
        {"id": "grounding", "label": "Grounding (if electrical)"},
        {"id": "ventilation", "label": "Ventilation (exhaust clear)"},
        {"id": "fire_extinguisher", "label": "Fire Extinguisher nearby"}
    ]
}

class PreStartCheckItem(BaseModel):
    id: str
    checked: bool
    fault: Optional[str] = None
    photo: Optional[str] = None

class PreStartCreate(BaseModel):
    workplace_id: str
    vehicle_type: str
    asset_number: str
    frequency: str  # "daily" or "weekly"
    odometer_hours: Optional[str] = None
    checklist_items: List[PreStartCheckItem]
    faults_found: bool = False
    fault_description: Optional[str] = None
    fault_photos: Optional[List[str]] = []
    action_taken: Optional[str] = None
    fit_for_use: bool = True
    signature_data: str
    additional_notes: Optional[str] = None

class HazardObservationCreate(BaseModel):
    workplace_id: str
    location: str
    hazard_type: str  # "unsafe_act", "unsafe_condition", "near_miss", "environmental", "other"
    description: str
    risk_level: str  # "low", "medium", "high", "extreme"
    immediate_action_taken: Optional[str] = None
    suggested_controls: Optional[str] = None
    photos: Optional[List[str]] = []
    witnesses: Optional[str] = None
    signature_data: str

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordReset(BaseModel):
    token: str
    new_password: str

# ===================== HELPERS =====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {"user_id": user_id, "email": email, "role": role, "exp": expiration}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def get_current_shift():
    """Determine current shift based on time"""
    hour = datetime.now().hour
    if 6 <= hour < 14:
        return "day"
    elif 14 <= hour < 22:
        return "afternoon"
    else:
        return "night"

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

# ===================== EMAIL HELPER =====================

async def send_take5_email(take5: dict, workplace: dict, worker: dict):
    if not resend.api_key or not workplace.get('supervisor_emails'):
        logger.warning("Email not configured or no supervisor emails")
        return False
    
    hazards_html = ""
    for h in take5.get('hazards', []):
        risk_color = "#10B981" if h['risk_level'] == 'low' else "#F59E0B" if h['risk_level'] == 'medium' else "#EF4444"
        hazards_html += f"""
        <tr>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;">{h['description']}</td>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;"><span style="background-color: {risk_color}; color: white; padding: 4px 12px; border-radius: 4px; text-transform: uppercase; font-size: 12px;">{h['risk_level']}</span></td>
            <td style="padding: 12px; border-bottom: 1px solid #E2E8F0;">{h['control_measure']}</td>
        </tr>"""
    
    overall_color = "#10B981" if take5['overall_risk_rating'] == 'low' else "#F59E0B" if take5['overall_risk_rating'] == 'medium' else "#EF4444"
    
    shift_label = SHIFTS.get(take5.get('shift', ''), {}).get('label', 'Not specified')
    ppe_list = ', '.join(take5.get('ppe_worn', [])) or 'None specified'
    weather_list = ', '.join(take5.get('weather_conditions', [])) or 'Not recorded'
    
    photo_section = f'<div style="margin: 20px 0;"><h3 style="color: #0F172A;">Work Area Photo</h3><img src="{take5["photo_data"]}" alt="Work Area" style="max-width: 100%; max-height: 400px; border-radius: 8px;" /></div>' if take5.get('photo_data') else ''
    
    html_content = f"""
    <!DOCTYPE html><html><head><meta charset="utf-8"><title>Take 5 Safety Report</title></head>
    <body style="font-family: Arial, sans-serif; background-color: #F8FAFC; margin: 0; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="background-color: #0F172A; padding: 24px; text-align: center;">
                <h1 style="color: #F59E0B; margin: 0; font-size: 24px; text-transform: uppercase;">Take 5 Safety Report</h1>
                <p style="color: #94A3B8; margin: 8px 0 0 0;">{shift_label}</p>
            </div>
            <div style="padding: 24px;">
                <div style="background-color: #F1F5F9; border-left: 4px solid #F59E0B; padding: 16px; margin-bottom: 20px;">
                    <p style="margin: 0; color: #64748B; font-size: 14px;">Submitted by</p>
                    <p style="margin: 4px 0 0 0; color: #0F172A; font-size: 18px; font-weight: bold;">{worker['full_name']}</p>
                    <p style="margin: 4px 0 0 0; color: #64748B; font-size: 14px;">{worker['email']}</p>
                </div>
                <table style="width: 100%; margin-bottom: 20px;">
                    <tr><td style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Workplace</span><br/><span style="color: #0F172A; font-weight: 600;">{workplace['name']}</span></td>
                    <td style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Location</span><br/><span style="color: #0F172A; font-weight: 600;">{take5['location_detail']}</span></td></tr>
                    <tr><td style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Weather</span><br/><span style="color: #0F172A;">{weather_list}</span></td>
                    <td style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">PPE Worn</span><br/><span style="color: #0F172A;">{ppe_list}</span></td></tr>
                    <tr><td colspan="2" style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Task Description</span><br/><span style="color: #0F172A;">{take5['task_description']}</span></td></tr>
                    <tr><td colspan="2" style="padding: 8px 0;"><span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Date/Time</span><br/><span style="color: #0F172A;">{take5['created_at']}</span></td></tr>
                </table>
                <h3 style="color: #0F172A; font-size: 16px; margin: 20px 0 10px 0; text-transform: uppercase; border-bottom: 2px solid #F59E0B; padding-bottom: 8px;">Hazards Identified</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead><tr style="background-color: #0F172A;"><th style="padding: 12px; text-align: left; color: white; font-size: 12px;">Hazard</th><th style="padding: 12px; text-align: left; color: white; font-size: 12px;">Risk</th><th style="padding: 12px; text-align: left; color: white; font-size: 12px;">Control</th></tr></thead>
                    <tbody>{hazards_html}</tbody>
                </table>
                <div style="margin: 20px 0; padding: 16px; background-color: #F1F5F9; border-radius: 8px;">
                    <span style="color: #64748B; font-size: 12px; text-transform: uppercase;">Overall Risk Rating</span><br/>
                    <span style="background-color: {overall_color}; color: white; padding: 6px 16px; border-radius: 4px; text-transform: uppercase; font-weight: bold; display: inline-block; margin-top: 8px;">{take5['overall_risk_rating']}</span>
                </div>
                {photo_section}
                <div style="margin: 20px 0;"><h3 style="color: #0F172A; font-size: 16px; margin-bottom: 10px;">Worker Signature</h3><div style="background-color: #F8FAFC; padding: 16px; border-radius: 8px; border: 1px solid #E2E8F0;"><img src="{take5['signature_data']}" alt="Signature" style="max-width: 300px; max-height: 100px;" /></div></div>
            </div>
            <div style="background-color: #0F172A; padding: 16px; text-align: center;"><p style="color: #64748B; margin: 0; font-size: 12px;">Digital Take 5 Safety System - TITAN SAFETY</p></div>
        </div>
    </body></html>"""
    
    try:
        params = {"from": SENDER_EMAIL, "to": workplace['supervisor_emails'], "subject": f"Take 5 Report - {worker['full_name']} - {workplace['name']} - {shift_label}", "html": html_content}
        email = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent: {email}")
        return True
    except Exception as e:
        logger.error(f"Email failed: {str(e)}")
        return False

# ===================== AUTH ROUTES =====================

@api_router.post("/auth/register")
async def register(user: UserRegister):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "user_id": user_id, "email": user.email, "password_hash": hash_password(user.password),
        "full_name": user.full_name, "company": user.company or "", "role": user.role or "worker",
        "profile_photo": user.profile_photo, "employee_id": user.employee_id,
        "phone": user.phone, "emergency_contact": user.emergency_contact,
        "emergency_phone": user.emergency_phone, 
        "assigned_workplaces": [],  # List of workplace_ids user has joined
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id, user.email, user_doc['role'])
    return {"token": token, "user": {k: v for k, v in user_doc.items() if k != 'password_hash' and k != '_id'}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user['user_id'], user['email'], user.get('role', 'worker'))
    return {"token": token, "user": {k: v for k, v in user.items() if k != 'password_hash'}}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {k: v for k, v in current_user.items() if k != 'password_hash'}

@api_router.put("/auth/profile")
async def update_profile(update: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"user_id": current_user['user_id']}, {"$set": update_data})
    updated = await db.users.find_one({"user_id": current_user['user_id']}, {"_id": 0})
    return {k: v for k, v in updated.items() if k != 'password_hash'}

@api_router.put("/auth/change-password")
async def change_password(request: ChangePassword, current_user: dict = Depends(get_current_user)):
    # Verify current password
    user = await db.users.find_one({"user_id": current_user['user_id']})
    if not verify_password(request.current_password, user['password_hash']):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    # Update password
    new_hash = hash_password(request.new_password)
    await db.users.update_one({"user_id": current_user['user_id']}, {"$set": {"password_hash": new_hash}})
    return {"message": "Password changed successfully"}

@api_router.put("/auth/saved-signature")
async def save_signature(signature_data: str = None, current_user: dict = Depends(get_current_user)):
    """Save or update user's signature for quick signing"""
    await db.users.update_one({"user_id": current_user['user_id']}, {"$set": {"saved_signature": signature_data}})
    return {"message": "Signature saved"}

# ===================== CONFIG ROUTES =====================

@api_router.get("/config/ppe-options")
async def get_ppe_options():
    return PPE_OPTIONS

@api_router.get("/config/hazard-templates/{industry}")
async def get_hazard_templates(industry: str):
    return HAZARD_TEMPLATES.get(industry, HAZARD_TEMPLATES['general'])

@api_router.get("/config/weather-options")
async def get_weather_options():
    return WEATHER_OPTIONS

@api_router.get("/config/shifts")
async def get_shifts():
    return {"shifts": SHIFTS, "current_shift": get_current_shift()}

@api_router.get("/config/risk-matrix")
async def get_risk_matrix():
    """Get the Australian Mining 5x5 Risk Matrix"""
    return RISK_MATRIX

# ===================== WORKPLACE ROUTES =====================

@api_router.post("/workplaces")
async def create_workplace(workplace: WorkplaceCreate, current_user: dict = Depends(get_current_user)):
    workplace_id = str(uuid.uuid4())
    join_code = generate_join_code()
    # Ensure unique join code
    while await db.workplaces.find_one({"join_code": join_code}):
        join_code = generate_join_code()
    
    workplace_doc = {
        "workplace_id": workplace_id, "name": workplace.name, "location": workplace.location,
        "supervisor_emails": [str(e) for e in workplace.supervisor_emails],
        "description": workplace.description or "", "industry_type": workplace.industry_type or "mining",
        "emergency_number": workplace.emergency_number or "",
        "join_code": join_code,  # Unique code for workers to join
        "created_by": current_user['user_id'], "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.workplaces.insert_one(workplace_doc)
    
    # Auto-assign the creator to the workplace
    await db.users.update_one(
        {"user_id": current_user['user_id']},
        {"$addToSet": {"assigned_workplaces": workplace_id}}
    )
    
    return {k: v for k, v in workplace_doc.items() if k != '_id'}

@api_router.get("/workplaces")
async def list_workplaces(current_user: dict = Depends(get_current_user)):
    """List all workplaces (for supervisors) or only assigned workplaces (for workers)"""
    if current_user.get('role') == 'supervisor':
        # Supervisors see all workplaces they supervise or created
        workplaces = await db.workplaces.find({
            "$or": [
                {"supervisor_emails": current_user['email']},
                {"created_by": current_user['user_id']}
            ]
        }, {"_id": 0}).to_list(1000)
    else:
        # Workers see only assigned workplaces
        assigned = current_user.get('assigned_workplaces', [])
        if assigned:
            workplaces = await db.workplaces.find({"workplace_id": {"$in": assigned}}, {"_id": 0}).to_list(1000)
        else:
            workplaces = []
    return workplaces

@api_router.get("/workplaces/all")
async def list_all_workplaces(current_user: dict = Depends(get_current_user)):
    """List all workplaces (admin view)"""
    workplaces = await db.workplaces.find({}, {"_id": 0}).to_list(1000)
    return workplaces

@api_router.get("/workplaces/my")
async def list_my_workplaces(current_user: dict = Depends(get_current_user)):
    """List workplaces the current user has joined"""
    assigned = current_user.get('assigned_workplaces', [])
    if not assigned:
        return []
    workplaces = await db.workplaces.find({"workplace_id": {"$in": assigned}}, {"_id": 0}).to_list(1000)
    return workplaces

@api_router.post("/workplaces/join")
async def join_workplace(join_data: WorkplaceJoin, current_user: dict = Depends(get_current_user)):
    """Join a workplace using its join code"""
    workplace = await db.workplaces.find_one({"join_code": join_data.join_code.upper()}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Invalid join code. Please check and try again.")
    
    # Check if already joined
    if workplace['workplace_id'] in current_user.get('assigned_workplaces', []):
        raise HTTPException(status_code=400, detail="You have already joined this workplace")
    
    # Add workplace to user's assigned workplaces
    await db.users.update_one(
        {"user_id": current_user['user_id']},
        {"$addToSet": {"assigned_workplaces": workplace['workplace_id']}}
    )
    
    return {"message": f"Successfully joined {workplace['name']}", "workplace": workplace}

@api_router.post("/workplaces/{workplace_id}/regenerate-code")
async def regenerate_join_code(workplace_id: str, current_user: dict = Depends(get_current_user)):
    """Regenerate the join code for a workplace (supervisors only)"""
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    # Check if user is authorized (supervisor or creator)
    if current_user['email'] not in workplace.get('supervisor_emails', []) and workplace.get('created_by') != current_user['user_id']:
        raise HTTPException(status_code=403, detail="Not authorized to regenerate join code")
    
    new_code = generate_join_code()
    while await db.workplaces.find_one({"join_code": new_code}):
        new_code = generate_join_code()
    
    await db.workplaces.update_one({"workplace_id": workplace_id}, {"$set": {"join_code": new_code}})
    return {"join_code": new_code}

@api_router.post("/workplaces/{workplace_id}/leave")
async def leave_workplace(workplace_id: str, current_user: dict = Depends(get_current_user)):
    """Leave a workplace"""
    await db.users.update_one(
        {"user_id": current_user['user_id']},
        {"$pull": {"assigned_workplaces": workplace_id}}
    )
    return {"message": "Successfully left workplace"}

@api_router.get("/workplaces/{workplace_id}")
async def get_workplace(workplace_id: str, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    return workplace

@api_router.get("/workplaces/{workplace_id}/members")
async def get_workplace_members(workplace_id: str, current_user: dict = Depends(get_current_user)):
    """Get all members assigned to a workplace"""
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    # Check authorization
    if current_user['email'] not in workplace.get('supervisor_emails', []) and current_user.get('role') != 'supervisor':
        raise HTTPException(status_code=403, detail="Not authorized")
    
    members = await db.users.find(
        {"assigned_workplaces": workplace_id},
        {"_id": 0, "password_hash": 0}
    ).to_list(1000)
    return members

@api_router.put("/workplaces/{workplace_id}")
async def update_workplace(workplace_id: str, update: WorkplaceUpdate, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": workplace_id})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if 'supervisor_emails' in update_data:
        update_data['supervisor_emails'] = [str(e) for e in update_data['supervisor_emails']]
    if update_data:
        await db.workplaces.update_one({"workplace_id": workplace_id}, {"$set": update_data})
    return await db.workplaces.find_one({"workplace_id": workplace_id}, {"_id": 0})

@api_router.delete("/workplaces/{workplace_id}")
async def delete_workplace(workplace_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.workplaces.delete_one({"workplace_id": workplace_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Workplace not found")
    # Remove from all users' assigned_workplaces
    await db.users.update_many({}, {"$pull": {"assigned_workplaces": workplace_id}})
    return {"message": "Deleted"}

# ===================== TAKE 5 ROUTES =====================

@api_router.post("/take5")
async def create_take5(take5: Take5Create, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": take5.workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    # Verify user is assigned to this workplace
    if take5.workplace_id not in current_user.get('assigned_workplaces', []):
        raise HTTPException(status_code=403, detail="You must join this workplace first using a join code")
    
    take5_id = str(uuid.uuid4())
    shift = take5.shift or get_current_shift()
    
    take5_doc = {
        "take5_id": take5_id, "workplace_id": take5.workplace_id, "workplace_name": workplace['name'],
        "worker_id": current_user['user_id'], "worker_name": current_user['full_name'],
        "worker_email": current_user['email'], "task_description": take5.task_description,
        "location_detail": take5.location_detail, "hazards": [h.model_dump() for h in take5.hazards],
        "overall_risk_rating": take5.overall_risk_rating, 
        "risk_matrix_selection": take5.risk_matrix_selection,  # Save interactive matrix selection
        "signature_data": take5.signature_data,
        "photo_data": take5.photo_data, "weather_conditions": take5.weather_conditions or [],
        "ppe_worn": take5.ppe_worn or [], "shift": shift, "crew_name": take5.crew_name,
        "fit_for_work": take5.fit_for_work if take5.fit_for_work is not None else True,
        "additional_notes": take5.additional_notes,
        "created_at": datetime.now(timezone.utc).isoformat(), "status": "submitted"
    }
    
    await db.take5s.insert_one(take5_doc)
    await send_take5_email(take5_doc, workplace, current_user)
    return {k: v for k, v in take5_doc.items() if k != '_id'}

@api_router.get("/take5")
async def list_take5s(
    workplace_id: Optional[str] = None,
    shift: Optional[str] = None,
    risk: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if workplace_id:
        query["workplace_id"] = workplace_id
    if shift:
        query["shift"] = shift
    if risk:
        query["overall_risk_rating"] = risk
    if date_from:
        query["created_at"] = {"$gte": date_from}
    if date_to:
        if "created_at" in query:
            query["created_at"]["$lte"] = date_to
        else:
            query["created_at"] = {"$lte": date_to}
    
    take5s = await db.take5s.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return take5s

@api_router.get("/take5/my")
async def list_my_take5s(current_user: dict = Depends(get_current_user)):
    take5s = await db.take5s.find({"worker_id": current_user['user_id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return take5s

@api_router.get("/take5/{take5_id}")
async def get_take5(take5_id: str, current_user: dict = Depends(get_current_user)):
    take5 = await db.take5s.find_one({"take5_id": take5_id}, {"_id": 0})
    if not take5:
        raise HTTPException(status_code=404, detail="Take 5 not found")
    return take5

# ===================== STATS & ANALYTICS =====================

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    """Get dashboard stats - user-specific counts"""
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    # Get user's assigned workplaces
    assigned_workplaces = current_user.get('assigned_workplaces', [])
    my_workplace_count = len(assigned_workplaces)
    
    # My personal stats
    my_total = await db.take5s.count_documents({"worker_id": current_user['user_id']})
    my_today = await db.take5s.count_documents({
        "worker_id": current_user['user_id'],
        "created_at": {"$gte": today_start}
    })
    my_week = await db.take5s.count_documents({
        "worker_id": current_user['user_id'],
        "created_at": {"$gte": week_start}
    })
    
    # My risk distribution
    my_high = await db.take5s.count_documents({
        "worker_id": current_user['user_id'],
        "overall_risk_rating": "high"
    })
    my_medium = await db.take5s.count_documents({
        "worker_id": current_user['user_id'],
        "overall_risk_rating": "medium"
    })
    my_low = await db.take5s.count_documents({
        "worker_id": current_user['user_id'],
        "overall_risk_rating": "low"
    })
    
    return {
        "my_take5s": my_total,
        "my_today": my_today,
        "my_week": my_week,
        "workplace_count": my_workplace_count,
        "current_shift": get_current_shift(),
        "risk_distribution": {"high": my_high, "medium": my_medium, "low": my_low}
    }

@api_router.get("/stats/shifts")
async def get_shift_stats(workplace_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    query = {"created_at": {"$gte": today_start}}
    if workplace_id:
        query["workplace_id"] = workplace_id
    
    pipeline = [
        {"$match": query},
        {"$group": {"_id": "$shift", "count": {"$sum": 1}, "high_risk": {"$sum": {"$cond": [{"$eq": ["$overall_risk_rating", "high"]}, 1, 0]}}}},
        {"$sort": {"_id": 1}}
    ]
    
    results = await db.take5s.aggregate(pipeline).to_list(10)
    shift_data = {r['_id']: {"count": r['count'], "high_risk": r['high_risk']} for r in results}
    
    return {
        "current_shift": get_current_shift(),
        "today": {
            "day": shift_data.get("day", {"count": 0, "high_risk": 0}),
            "afternoon": shift_data.get("afternoon", {"count": 0, "high_risk": 0}),
            "night": shift_data.get("night", {"count": 0, "high_risk": 0})
        }
    }

@api_router.get("/stats/trends")
async def get_trend_stats(days: int = 7, workplace_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    start_date = (now - timedelta(days=days)).replace(hour=0, minute=0, second=0, microsecond=0)
    
    query = {"created_at": {"$gte": start_date.isoformat()}}
    if workplace_id:
        query["workplace_id"] = workplace_id
    
    pipeline = [
        {"$match": query},
        {"$addFields": {"date": {"$substr": ["$created_at", 0, 10]}}},
        {"$group": {
            "_id": "$date",
            "total": {"$sum": 1},
            "high": {"$sum": {"$cond": [{"$eq": ["$overall_risk_rating", "high"]}, 1, 0]}},
            "medium": {"$sum": {"$cond": [{"$eq": ["$overall_risk_rating", "medium"]}, 1, 0]}},
            "low": {"$sum": {"$cond": [{"$eq": ["$overall_risk_rating", "low"]}, 1, 0]}}
        }},
        {"$sort": {"_id": 1}}
    ]
    
    results = await db.take5s.aggregate(pipeline).to_list(100)
    return {"days": days, "data": results}

@api_router.get("/stats/compliance")
async def get_compliance_stats(workplace_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    base_query = {}
    if workplace_id:
        base_query["workplace_id"] = workplace_id
    
    # Count unique workers
    workers_pipeline = [{"$match": base_query}, {"$group": {"_id": "$worker_id"}}]
    unique_workers = len(await db.take5s.aggregate(workers_pipeline).to_list(10000))
    
    today_count = await db.take5s.count_documents({**base_query, "created_at": {"$gte": today_start}})
    week_count = await db.take5s.count_documents({**base_query, "created_at": {"$gte": week_start}})
    month_count = await db.take5s.count_documents({**base_query, "created_at": {"$gte": month_start}})
    
    # PPE compliance
    ppe_pipeline = [
        {"$match": {**base_query, "created_at": {"$gte": week_start}}},
        {"$project": {"ppe_count": {"$size": {"$ifNull": ["$ppe_worn", []]}}}},
        {"$group": {"_id": None, "avg_ppe": {"$avg": "$ppe_count"}, "total": {"$sum": 1}}}
    ]
    ppe_result = await db.take5s.aggregate(ppe_pipeline).to_list(1)
    avg_ppe = ppe_result[0]['avg_ppe'] if ppe_result else 0
    
    return {
        "unique_workers": unique_workers,
        "today_submissions": today_count,
        "week_submissions": week_count,
        "month_submissions": month_count,
        "avg_ppe_items_worn": round(avg_ppe, 1),
        "compliance_score": min(100, round((week_count / max(unique_workers * 5, 1)) * 100))
    }

# ===================== SUPERVISOR ROUTES =====================

@api_router.get("/supervisor/workplaces")
async def get_supervisor_workplaces(current_user: dict = Depends(get_current_user)):
    """Get workplaces where current user is a supervisor"""
    workplaces = await db.workplaces.find({
        "$or": [
            {"supervisor_emails": current_user['email']},
            {"created_by": current_user['user_id']}
        ]
    }, {"_id": 0}).to_list(1000)
    
    # Add member count to each workplace
    for wp in workplaces:
        member_count = await db.users.count_documents({"assigned_workplaces": wp['workplace_id']})
        wp['member_count'] = member_count
    
    return workplaces

@api_router.get("/supervisor/employees")
async def get_supervised_employees(current_user: dict = Depends(get_current_user)):
    workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0, "workplace_id": 1}).to_list(1000)
    workplace_ids = [w['workplace_id'] for w in workplaces]
    
    if not workplace_ids:
        return []
    
    # Use $lookup to avoid N+1 query pattern
    pipeline = [
        {"$match": {"workplace_id": {"$in": workplace_ids}}},
        {"$group": {"_id": "$worker_id", "worker_name": {"$first": "$worker_name"}, "worker_email": {"$first": "$worker_email"}, "total_take5s": {"$sum": 1}, "last_take5": {"$max": "$created_at"}}},
        {"$lookup": {"from": "users", "localField": "_id", "foreignField": "user_id", "as": "user_data"}},
        {"$unwind": {"path": "$user_data", "preserveNullAndEmptyArrays": True}},
        {"$project": {
            "user_id": "$_id", "worker_name": 1, "worker_email": 1, "total_take5s": 1, "last_take5": 1,
            "profile_photo": "$user_data.profile_photo", "phone": "$user_data.phone", "_id": 0
        }},
        {"$sort": {"worker_name": 1}}
    ]
    
    return await db.take5s.aggregate(pipeline).to_list(1000)

@api_router.get("/supervisor/employee/{worker_id}/stats")
async def get_employee_stats(worker_id: str, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    year_start = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    base = {"worker_id": worker_id}
    today = await db.take5s.count_documents({**base, "created_at": {"$gte": today_start}})
    week = await db.take5s.count_documents({**base, "created_at": {"$gte": week_start}})
    month = await db.take5s.count_documents({**base, "created_at": {"$gte": month_start}})
    year = await db.take5s.count_documents({**base, "created_at": {"$gte": year_start}})
    total = await db.take5s.count_documents(base)
    
    high = await db.take5s.count_documents({**base, "overall_risk_rating": "high"})
    medium = await db.take5s.count_documents({**base, "overall_risk_rating": "medium"})
    low = await db.take5s.count_documents({**base, "overall_risk_rating": "low"})
    extreme = await db.take5s.count_documents({**base, "overall_risk_rating": "extreme"})
    
    employee = await db.users.find_one({"user_id": worker_id}, {"_id": 0, "password_hash": 0})
    
    return {
        "employee": employee,
        "today": today, "week": week, "month": month, "year": year, "total": total,
        "risk_distribution": {"high": high, "medium": medium, "low": low, "extreme": extreme}
    }

@api_router.get("/supervisor/employee/{worker_id}/take5s")
async def get_employee_take5s(worker_id: str, period: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    query = {"worker_id": worker_id}
    
    if period == "today":
        query["created_at"] = {"$gte": now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()}
    elif period == "week":
        query["created_at"] = {"$gte": (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()}
    elif period == "month":
        query["created_at"] = {"$gte": now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()}
    elif period == "year":
        query["created_at"] = {"$gte": now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()}
    
    return await db.take5s.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)

@api_router.get("/supervisor/stats/overview")
async def get_supervisor_overview(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0}).to_list(1000)
    workplace_ids = [w['workplace_id'] for w in workplaces]
    
    if not workplace_ids:
        return {"workplaces": [], "total_employees": 0, "total_take5s": 0, "today_take5s": 0, "shift_breakdown": {}, "risk_distribution": {"high": 0, "medium": 0, "low": 0}}
    
    base = {"workplace_id": {"$in": workplace_ids}}
    total = await db.take5s.count_documents(base)
    today = await db.take5s.count_documents({**base, "created_at": {"$gte": today_start}})
    
    emp_pipeline = [{"$match": base}, {"$group": {"_id": "$worker_id"}}]
    employees = len(await db.take5s.aggregate(emp_pipeline).to_list(10000))
    
    shift_pipeline = [{"$match": {**base, "created_at": {"$gte": today_start}}}, {"$group": {"_id": "$shift", "count": {"$sum": 1}}}]
    shift_results = await db.take5s.aggregate(shift_pipeline).to_list(10)
    shift_breakdown = {s['_id']: s['count'] for s in shift_results}
    
    high = await db.take5s.count_documents({**base, "overall_risk_rating": "high"})
    medium = await db.take5s.count_documents({**base, "overall_risk_rating": "medium"})
    low = await db.take5s.count_documents({**base, "overall_risk_rating": "low"})
    
    return {
        "workplaces": workplaces, "total_employees": employees, "total_take5s": total,
        "today_take5s": today, "current_shift": get_current_shift(),
        "shift_breakdown": shift_breakdown, "risk_distribution": {"high": high, "medium": medium, "low": low}
    }

@api_router.get("/supervisor/live")
async def get_live_data(current_user: dict = Depends(get_current_user)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0}).to_list(1000)
    workplace_ids = [w['workplace_id'] for w in workplaces]
    
    if not workplace_ids:
        return {"today_take5s": [], "employee_stats": [], "current_shift": get_current_shift()}
    
    today_take5s = await db.take5s.find({"workplace_id": {"$in": workplace_ids}, "created_at": {"$gte": today_start}}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Use $lookup to avoid N+1 query pattern
    pipeline = [
        {"$match": {"workplace_id": {"$in": workplace_ids}, "created_at": {"$gte": today_start}}},
        {"$group": {"_id": "$worker_id", "worker_name": {"$first": "$worker_name"}, "today_count": {"$sum": 1}, "last_take5_time": {"$max": "$created_at"}, "shifts_worked": {"$addToSet": "$shift"}}},
        {"$lookup": {"from": "users", "localField": "_id", "foreignField": "user_id", "as": "user_data"}},
        {"$unwind": {"path": "$user_data", "preserveNullAndEmptyArrays": True}},
        {"$project": {
            "user_id": "$_id", "worker_name": 1, "today_count": 1, "last_take5_time": 1, "shifts_worked": 1,
            "profile_photo": "$user_data.profile_photo", "_id": 0
        }},
        {"$sort": {"today_count": -1}}
    ]
    
    employee_stats = await db.take5s.aggregate(pipeline).to_list(100)
    return {"today_take5s": today_take5s, "employee_stats": employee_stats, "current_shift": get_current_shift()}

# ===================== PRE-START ROUTES =====================

@api_router.get("/config/vehicle-types")
async def get_vehicle_types():
    return VEHICLE_TYPES

@api_router.get("/config/prestart-checklist/{vehicle_type}")
async def get_prestart_checklist(vehicle_type: str):
    vehicle = VEHICLE_TYPES.get(vehicle_type)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle type not found")
    category = vehicle.get("category", "equipment")
    return {"vehicle_type": vehicle_type, "vehicle_label": vehicle["label"], "checklist": PRESTART_CHECKLISTS.get(category, PRESTART_CHECKLISTS["equipment"])}

@api_router.post("/prestart")
async def create_prestart(prestart: PreStartCreate, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": prestart.workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    if prestart.workplace_id not in current_user.get('assigned_workplaces', []):
        raise HTTPException(status_code=403, detail="You must join this workplace first")
    
    prestart_id = str(uuid.uuid4())
    vehicle = VEHICLE_TYPES.get(prestart.vehicle_type, {})
    
    prestart_doc = {
        "prestart_id": prestart_id, "workplace_id": prestart.workplace_id, "workplace_name": workplace['name'],
        "worker_id": current_user['user_id'], "worker_name": current_user['full_name'], "worker_email": current_user['email'],
        "vehicle_type": prestart.vehicle_type, "vehicle_label": vehicle.get("label", prestart.vehicle_type),
        "asset_number": prestart.asset_number, "frequency": prestart.frequency,
        "odometer_hours": prestart.odometer_hours, "checklist_items": [item.model_dump() for item in prestart.checklist_items],
        "faults_found": prestart.faults_found, "fault_description": prestart.fault_description,
        "fault_photos": prestart.fault_photos or [], "action_taken": prestart.action_taken,
        "fit_for_use": prestart.fit_for_use, "signature_data": prestart.signature_data,
        "additional_notes": prestart.additional_notes,
        "created_at": datetime.now(timezone.utc).isoformat(), "status": "submitted"
    }
    
    await db.prestarts.insert_one(prestart_doc)
    
    # Send email notification
    try:
        status_text = "FIT FOR USE" if prestart.fit_for_use else "NOT FIT FOR USE - FAULTS FOUND"
        email_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: {'#10B981' if prestart.fit_for_use else '#EF4444'}; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">PRE-START INSPECTION</h1>
                <p style="margin: 10px 0 0 0; font-size: 24px; font-weight: bold;">{status_text}</p>
            </div>
            <div style="padding: 20px; background: #f8f9fa;">
                <h2 style="color: #1f2937; border-bottom: 2px solid #f59e0b; padding-bottom: 10px;">Details</h2>
                <table style="width: 100%; border-collapse: collapse;">
                    <tr><td style="padding: 8px 0; color: #6b7280;">Worker:</td><td style="padding: 8px 0; font-weight: bold;">{current_user['full_name']}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Site:</td><td style="padding: 8px 0; font-weight: bold;">{workplace['name']}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Vehicle:</td><td style="padding: 8px 0; font-weight: bold;">{vehicle.get('label', prestart.vehicle_type)}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Asset #:</td><td style="padding: 8px 0; font-weight: bold;">{prestart.asset_number}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Type:</td><td style="padding: 8px 0; font-weight: bold;">{prestart.frequency.upper()}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Date/Time:</td><td style="padding: 8px 0; font-weight: bold;">{datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M UTC')}</td></tr>
                </table>
                {f'<div style="background: #FEE2E2; border: 1px solid #EF4444; padding: 15px; margin-top: 15px; border-radius: 8px;"><h3 style="color: #DC2626; margin: 0 0 10px 0;">FAULTS REPORTED</h3><p>{prestart.fault_description}</p></div>' if prestart.faults_found else ''}
            </div>
        </div>
        """
        for supervisor_email in workplace.get('supervisor_emails', []):
            resend.Emails.send({"from": SENDER_EMAIL, "to": supervisor_email, "subject": f"Pre-Start: {vehicle.get('label')} - {prestart.asset_number} - {status_text}", "html": email_html})
    except Exception as e:
        logger.error(f"Failed to send pre-start email: {e}")
    
    return {k: v for k, v in prestart_doc.items() if k != '_id'}

@api_router.get("/prestarts")
async def list_prestarts(workplace_id: Optional[str] = None, worker_id: Optional[str] = None, limit: int = 50, current_user: dict = Depends(get_current_user)):
    query = {}
    if workplace_id:
        query["workplace_id"] = workplace_id
    if worker_id:
        query["worker_id"] = worker_id
    else:
        query["worker_id"] = current_user['user_id']
    
    prestarts = await db.prestarts.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return prestarts

@api_router.get("/prestarts/{prestart_id}")
async def get_prestart(prestart_id: str, current_user: dict = Depends(get_current_user)):
    prestart = await db.prestarts.find_one({"prestart_id": prestart_id}, {"_id": 0})
    if not prestart:
        raise HTTPException(status_code=404, detail="Pre-start not found")
    return prestart

# ===================== HAZARD OBSERVATION ROUTES =====================

@api_router.post("/hazard-observation")
async def create_hazard_observation(hazard: HazardObservationCreate, current_user: dict = Depends(get_current_user)):
    workplace = await db.workplaces.find_one({"workplace_id": hazard.workplace_id}, {"_id": 0})
    if not workplace:
        raise HTTPException(status_code=404, detail="Workplace not found")
    
    if hazard.workplace_id not in current_user.get('assigned_workplaces', []):
        raise HTTPException(status_code=403, detail="You must join this workplace first")
    
    observation_id = str(uuid.uuid4())
    
    observation_doc = {
        "observation_id": observation_id, "workplace_id": hazard.workplace_id, "workplace_name": workplace['name'],
        "reporter_id": current_user['user_id'], "reporter_name": current_user['full_name'], "reporter_email": current_user['email'],
        "location": hazard.location, "hazard_type": hazard.hazard_type, "description": hazard.description,
        "risk_level": hazard.risk_level, "immediate_action_taken": hazard.immediate_action_taken,
        "suggested_controls": hazard.suggested_controls, "photos": hazard.photos or [],
        "witnesses": hazard.witnesses, "signature_data": hazard.signature_data,
        "created_at": datetime.now(timezone.utc).isoformat(), "status": "open"
    }
    
    await db.hazard_observations.insert_one(observation_doc)
    
    # Send email notification
    try:
        risk_colors = {"low": "#10B981", "medium": "#F59E0B", "high": "#EF4444", "extreme": "#7C3AED"}
        hazard_types = {"unsafe_act": "Unsafe Act", "unsafe_condition": "Unsafe Condition", "near_miss": "Near Miss", "environmental": "Environmental", "other": "Other"}
        email_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: {risk_colors.get(hazard.risk_level, '#EF4444')}; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">HAZARD OBSERVATION</h1>
                <p style="margin: 10px 0 0 0; font-size: 24px; font-weight: bold;">{hazard.risk_level.upper()} RISK</p>
            </div>
            <div style="padding: 20px; background: #f8f9fa;">
                <table style="width: 100%; border-collapse: collapse;">
                    <tr><td style="padding: 8px 0; color: #6b7280;">Reported By:</td><td style="padding: 8px 0; font-weight: bold;">{current_user['full_name']}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Site:</td><td style="padding: 8px 0; font-weight: bold;">{workplace['name']}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Location:</td><td style="padding: 8px 0; font-weight: bold;">{hazard.location}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Type:</td><td style="padding: 8px 0; font-weight: bold;">{hazard_types.get(hazard.hazard_type, hazard.hazard_type)}</td></tr>
                    <tr><td style="padding: 8px 0; color: #6b7280;">Date/Time:</td><td style="padding: 8px 0; font-weight: bold;">{datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M UTC')}</td></tr>
                </table>
                <div style="background: white; padding: 15px; margin-top: 15px; border-radius: 8px; border-left: 4px solid {risk_colors.get(hazard.risk_level, '#EF4444')};">
                    <h3 style="margin: 0 0 10px 0;">Description</h3>
                    <p style="margin: 0;">{hazard.description}</p>
                </div>
                {f'<div style="background: #ECFDF5; padding: 15px; margin-top: 15px; border-radius: 8px;"><h3 style="color: #065F46; margin: 0 0 10px 0;">Immediate Action Taken</h3><p style="margin: 0;">{hazard.immediate_action_taken}</p></div>' if hazard.immediate_action_taken else ''}
            </div>
        </div>
        """
        for supervisor_email in workplace.get('supervisor_emails', []):
            resend.Emails.send({"from": SENDER_EMAIL, "to": supervisor_email, "subject": f"Hazard Observation: {hazard.risk_level.upper()} - {workplace['name']}", "html": email_html})
    except Exception as e:
        logger.error(f"Failed to send hazard observation email: {e}")
    
    return {k: v for k, v in observation_doc.items() if k != '_id'}

@api_router.get("/hazard-observations")
async def list_hazard_observations(workplace_id: Optional[str] = None, status: Optional[str] = None, limit: int = 50, current_user: dict = Depends(get_current_user)):
    query = {}
    if workplace_id:
        query["workplace_id"] = workplace_id
    if status:
        query["status"] = status
    
    # Workers see their own, supervisors see all from their workplaces
    if current_user.get('role') == 'supervisor':
        workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0, "workplace_id": 1}).to_list(1000)
        workplace_ids = [w['workplace_id'] for w in workplaces]
        if workplace_ids and "workplace_id" not in query:
            query["workplace_id"] = {"$in": workplace_ids}
    else:
        query["reporter_id"] = current_user['user_id']
    
    observations = await db.hazard_observations.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return observations

@api_router.get("/hazard-observations/{observation_id}")
async def get_hazard_observation(observation_id: str, current_user: dict = Depends(get_current_user)):
    observation = await db.hazard_observations.find_one({"observation_id": observation_id}, {"_id": 0})
    if not observation:
        raise HTTPException(status_code=404, detail="Hazard observation not found")
    return observation

@api_router.put("/hazard-observations/{observation_id}/status")
async def update_hazard_status(observation_id: str, status: str, current_user: dict = Depends(get_current_user)):
    if status not in ["open", "in_progress", "closed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    await db.hazard_observations.update_one({"observation_id": observation_id}, {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat(), "updated_by": current_user['user_id']}})
    return {"message": "Status updated"}

# ===================== PASSWORD RESET ROUTES =====================

@api_router.post("/auth/forgot-password")
async def forgot_password(request: PasswordResetRequest):
    user = await db.users.find_one({"email": request.email})
    if not user:
        # Don't reveal if user exists
        return {"message": "If an account exists with this email, a reset link has been sent"}
    
    # Generate reset token
    reset_token = str(uuid.uuid4())
    expires_at = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
    
    await db.password_resets.insert_one({"token": reset_token, "user_id": user['user_id'], "email": request.email, "expires_at": expires_at, "used": False})
    
    # Send email
    try:
        reset_link = f"{os.environ.get('FRONTEND_URL', 'https://safe5.preview.emergentagent.com')}/reset-password?token={reset_token}"
        email_html = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #1F2937; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">SAFE 5</h1>
                <p style="margin: 10px 0 0 0;">Password Reset Request</p>
            </div>
            <div style="padding: 20px; background: #f8f9fa;">
                <p>Hi {user['full_name']},</p>
                <p>You requested to reset your password. Click the button below to set a new password:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{reset_link}" style="background: #F59E0B; color: #1F2937; padding: 15px 30px; text-decoration: none; font-weight: bold; border-radius: 8px;">Reset Password</a>
                </div>
                <p style="color: #6b7280; font-size: 14px;">This link expires in 1 hour. If you didn't request this, please ignore this email.</p>
            </div>
        </div>
        """
        resend.Emails.send({"from": SENDER_EMAIL, "to": request.email, "subject": "Safe 5 - Password Reset", "html": email_html})
    except Exception as e:
        logger.error(f"Failed to send password reset email: {e}")
    
    return {"message": "If an account exists with this email, a reset link has been sent"}

@api_router.post("/auth/reset-password")
async def reset_password(request: PasswordReset):
    reset_record = await db.password_resets.find_one({"token": request.token, "used": False})
    if not reset_record:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # Check expiration
    if datetime.fromisoformat(reset_record['expires_at'].replace('Z', '+00:00')) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    # Update password
    new_hash = hash_password(request.new_password)
    await db.users.update_one({"user_id": reset_record['user_id']}, {"$set": {"password_hash": new_hash}})
    
    # Mark token as used
    await db.password_resets.update_one({"token": request.token}, {"$set": {"used": True}})
    
    return {"message": "Password reset successfully"}

# ===================== HISTORY & STATS ROUTES =====================

@api_router.get("/history/take5s")
async def get_take5_history(year: Optional[int] = None, month: Optional[int] = None, day: Optional[int] = None, workplace_id: Optional[str] = None, limit: int = 100, current_user: dict = Depends(get_current_user)):
    query = {}
    
    # Build date filter
    if year:
        start_date = datetime(year, month or 1, day or 1, tzinfo=timezone.utc)
        if day:
            end_date = start_date + timedelta(days=1)
        elif month:
            if month == 12:
                end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        query["created_at"] = {"$gte": start_date.isoformat(), "$lt": end_date.isoformat()}
    
    if workplace_id:
        query["workplace_id"] = workplace_id
    
    # Workers see their own, supervisors see all from their workplaces
    if current_user.get('role') == 'supervisor':
        workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0, "workplace_id": 1}).to_list(1000)
        workplace_ids = [w['workplace_id'] for w in workplaces]
        if workplace_ids and "workplace_id" not in query:
            query["workplace_id"] = {"$in": workplace_ids}
    else:
        query["worker_id"] = current_user['user_id']
    
    take5s = await db.take5s.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return take5s

@api_router.get("/history/prestarts")
async def get_prestart_history(year: Optional[int] = None, month: Optional[int] = None, workplace_id: Optional[str] = None, limit: int = 100, current_user: dict = Depends(get_current_user)):
    query = {}
    
    if year:
        start_date = datetime(year, month or 1, 1, tzinfo=timezone.utc)
        if month:
            if month == 12:
                end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        query["created_at"] = {"$gte": start_date.isoformat(), "$lt": end_date.isoformat()}
    
    if workplace_id:
        query["workplace_id"] = workplace_id
    
    if current_user.get('role') == 'supervisor':
        workplaces = await db.workplaces.find({"supervisor_emails": current_user['email']}, {"_id": 0, "workplace_id": 1}).to_list(1000)
        workplace_ids = [w['workplace_id'] for w in workplaces]
        if workplace_ids and "workplace_id" not in query:
            query["workplace_id"] = {"$in": workplace_ids}
    else:
        query["worker_id"] = current_user['user_id']
    
    prestarts = await db.prestarts.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return prestarts

@api_router.get("/stats/summary")
async def get_stats_summary(current_user: dict = Depends(get_current_user)):
    """Get summary stats for current user - Take 5s, Pre-Starts, Hazard Observations"""
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    week_start = (now - timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    user_id = current_user['user_id']
    
    return {
        "take5s": {
            "total": await db.take5s.count_documents({"worker_id": user_id}),
            "today": await db.take5s.count_documents({"worker_id": user_id, "created_at": {"$gte": today_start}}),
            "week": await db.take5s.count_documents({"worker_id": user_id, "created_at": {"$gte": week_start}}),
            "month": await db.take5s.count_documents({"worker_id": user_id, "created_at": {"$gte": month_start}})
        },
        "prestarts": {
            "total": await db.prestarts.count_documents({"worker_id": user_id}),
            "today": await db.prestarts.count_documents({"worker_id": user_id, "created_at": {"$gte": today_start}}),
            "week": await db.prestarts.count_documents({"worker_id": user_id, "created_at": {"$gte": week_start}})
        },
        "hazard_observations": {
            "total": await db.hazard_observations.count_documents({"reporter_id": user_id}),
            "open": await db.hazard_observations.count_documents({"reporter_id": user_id, "status": "open"})
        },
        "workplaces": len(current_user.get('assigned_workplaces', []))
    }

@api_router.get("/")
async def root():
    return {"message": "Safe 5 - Digital Safety Management API", "version": "3.0"}

app.include_router(api_router)
app.add_middleware(CORSMiddleware, allow_credentials=True, allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','), allow_methods=["*"], allow_headers=["*"])

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
