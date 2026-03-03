from fastapi import FastAPI, APIRouter, HTTPException, Header, Response, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    student_id_image: Optional[str] = None
    edu_email: Optional[str] = None
    verified: bool = False
    google_id: Optional[str] = None
    points: int = 0
    daily_check_in_streak: int = 0
    last_check_in_date: Optional[str] = None
    created_at: datetime
    
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str
    
class UserLogin(BaseModel):
    email: EmailStr
    password: str

class StudentVerification(BaseModel):
    student_id_image: str  # base64
    edu_email: EmailStr

class Discount(BaseModel):
    discount_id: str
    brand_name: str
    brand_logo: str  # base64 or URL
    category: str
    discount_percentage: int
    description: str
    terms: str
    promo_code: str
    valid_until: str
    points_reward: int
    is_active: bool = True
    created_at: datetime

class UserFavorite(BaseModel):
    favorite_id: str
    user_id: str
    discount_id: str
    saved_at: datetime

class UserActivity(BaseModel):
    activity_id: str
    user_id: str
    activity_type: str  # check_in, view_offer, use_offer, referral
    points_earned: int
    discount_id: Optional[str] = None
    timestamp: datetime

class DailyCheckIn(BaseModel):
    check_in_id: str
    user_id: str
    check_in_date: str
    points_earned: int
    streak_count: int
    timestamp: datetime

class SessionData(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

def verify_jwt_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload.get('user_id')
    except:
        return None

async def get_current_user(request: Request, authorization: Optional[str] = Header(None)) -> dict:
    """Get current user from session_token cookie or Authorization header"""
    session_token = None
    
    # Try cookie first
    session_token = request.cookies.get('session_token')
    
    # Fallback to Authorization header
    if not session_token and authorization:
        if authorization.startswith('Bearer '):
            session_token = authorization.replace('Bearer ', '')
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check if it's a JWT token or session token
    user_id = verify_jwt_token(session_token)
    if user_id:
        # JWT token - get user from database
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        return user_doc
    
    # Session token - check sessions collection
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user_doc

# ==================== MOCK DATA INITIALIZATION ====================

async def initialize_mock_data():
    """Initialize database with mock discount data"""
    existing = await db.discounts.count_documents({})
    if existing > 0:
        return
    
    mock_discounts = [
        # Tech & Software
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Adobe Creative Cloud",
            "brand_logo": "https://img.logo.dev/adobe.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Tech & Software",
            "discount_percentage": 100,
            "description": "Free Adobe CC Pro worth ₹20,000 for students",
            "terms": "Valid student ID required. Annual subscription.",
            "promo_code": "ADOBEFREE",
            "valid_until": "2025-12-31",
            "points_reward": 20,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Spotify Premium",
            "brand_logo": "https://img.logo.dev/spotify.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Tech & Software",
            "discount_percentage": 50,
            "description": "Spotify Premium for Students at 50% off",
            "terms": "Verify student status every 12 months",
            "promo_code": "SPOTIFY50",
            "valid_until": "2025-12-31",
            "points_reward": 8,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Microsoft Office 365",
            "brand_logo": "https://img.logo.dev/microsoft.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Tech & Software",
            "discount_percentage": 100,
            "description": "Free Microsoft Office 365 for students with valid .edu email",
            "terms": "Must have valid institutional email",
            "promo_code": "MS365FREE",
            "valid_until": "2025-12-31",
            "points_reward": 15,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Notion",
            "brand_logo": "https://img.logo.dev/notion.so?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Tech & Software",
            "discount_percentage": 100,
            "description": "Free Notion Personal Pro for students and educators",
            "terms": "Verify with student email",
            "promo_code": "NOTIONEDU",
            "valid_until": "2025-12-31",
            "points_reward": 10,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        # Fashion
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Nike",
            "brand_logo": "https://img.logo.dev/nike.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Fashion",
            "discount_percentage": 10,
            "description": "10% off on all Nike products for students",
            "terms": "Verify student status with UNiDAYS",
            "promo_code": "NIKE10STU",
            "valid_until": "2025-12-31",
            "points_reward": 5,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Myntra",
            "brand_logo": "https://img.logo.dev/myntra.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Fashion",
            "discount_percentage": 20,
            "description": "Extra 20% off on student campus collection",
            "terms": "Valid on select items only",
            "promo_code": "MYNTRA20",
            "valid_until": "2025-12-31",
            "points_reward": 6,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Adidas",
            "brand_logo": "https://img.logo.dev/adidas.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Fashion",
            "discount_percentage": 15,
            "description": "15% student discount on Adidas online store",
            "terms": "One-time verification required",
            "promo_code": "ADIDAS15",
            "valid_until": "2025-12-31",
            "points_reward": 5,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        # Electronics
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "boAt",
            "brand_logo": "https://img.logo.dev/boat-lifestyle.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Electronics",
            "discount_percentage": 25,
            "description": "25% off on boAt audio products for students",
            "terms": "Valid on headphones and earbuds",
            "promo_code": "BOAT25STU",
            "valid_until": "2025-12-31",
            "points_reward": 8,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Apple",
            "brand_logo": "https://img.logo.dev/apple.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Electronics",
            "discount_percentage": 10,
            "description": "Student discount on Mac, iPad, and AppleCare+",
            "terms": "Verify with UNiDAYS or in-store",
            "promo_code": "APPLEEDU",
            "valid_until": "2025-12-31",
            "points_reward": 20,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Samsung",
            "brand_logo": "https://img.logo.dev/samsung.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Electronics",
            "discount_percentage": 15,
            "description": "Student discount on Galaxy devices and accessories",
            "terms": "Valid student ID required",
            "promo_code": "SAMSUNG15",
            "valid_until": "2025-12-31",
            "points_reward": 15,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        # Food & Dining
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Zomato",
            "brand_logo": "https://img.logo.dev/zomato.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Food & Dining",
            "discount_percentage": 30,
            "description": "30% off on first 3 orders for students",
            "terms": "Min order value ₹199",
            "promo_code": "ZOMATO30",
            "valid_until": "2025-12-31",
            "points_reward": 5,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Swiggy",
            "brand_logo": "https://img.logo.dev/swiggy.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Food & Dining",
            "discount_percentage": 99,
            "description": "Swiggy One at ₹1 for students - Get free delivery and exclusive discounts",
            "terms": "Limited time offer for students. Renews at full price after first month.",
            "promo_code": "SWIGGY1",
            "valid_until": "2025-12-31",
            "points_reward": 15,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Starbucks",
            "brand_logo": "https://img.logo.dev/starbucks.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Food & Dining",
            "discount_percentage": 15,
            "description": "15% off on all Starbucks beverages for students",
            "terms": "Show valid student ID in-store",
            "promo_code": "SBUX15STU",
            "valid_until": "2025-12-31",
            "points_reward": 4,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        # Education
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Coursera",
            "brand_logo": "https://img.logo.dev/coursera.org?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Education",
            "discount_percentage": 50,
            "description": "50% off on Coursera Plus for students",
            "terms": "Annual subscription only",
            "promo_code": "COURSERA50",
            "valid_until": "2025-12-31",
            "points_reward": 12,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Udemy",
            "brand_logo": "https://img.logo.dev/udemy.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Education",
            "discount_percentage": 85,
            "description": "Up to 85% off on select courses for students",
            "terms": "Limited time offer on selected courses",
            "promo_code": "UDEMY85",
            "valid_until": "2025-12-31",
            "points_reward": 8,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Skillshare",
            "brand_logo": "https://img.logo.dev/skillshare.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Education",
            "discount_percentage": 40,
            "description": "40% off annual Skillshare membership for students",
            "terms": "First year only",
            "promo_code": "SKILL40STU",
            "valid_until": "2025-12-31",
            "points_reward": 10,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        # Travel
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "MakeMyTrip",
            "brand_logo": "https://img.logo.dev/makemytrip.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Travel",
            "discount_percentage": 20,
            "description": "Student discount on domestic flights and hotels",
            "terms": "Valid student ID required at check-in",
            "promo_code": "MMT20STU",
            "valid_until": "2025-12-31",
            "points_reward": 10,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
        {
            "discount_id": f"discount_{uuid.uuid4().hex[:12]}",
            "brand_name": "Uber",
            "brand_logo": "https://img.logo.dev/uber.com?token=pk_X-NrP0JzQt2p7fe58hEF_A",
            "category": "Travel",
            "discount_percentage": 15,
            "description": "15% off on 5 Uber rides for students",
            "terms": "New users only",
            "promo_code": "UBER15NEW",
            "valid_until": "2025-12-31",
            "points_reward": 6,
            "is_active": True,
            "created_at": datetime.now(timezone.utc)
        },
    ]
    
    await db.discounts.insert_many(mock_discounts)
    logging.info(f"Initialized {len(mock_discounts)} mock discounts")

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    """Register new user with JWT authentication"""
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    hashed_pw = hash_password(user_data.password)
    
    user_doc = {
        "user_id": user_id,
        "email": user_data.email,
        "password_hash": hashed_pw,
        "name": user_data.name,
        "picture": None,
        "student_id_image": None,
        "edu_email": None,
        "verified": False,
        "google_id": None,
        "points": 0,
        "daily_check_in_streak": 0,
        "last_check_in_date": None,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.users.insert_one(user_doc)
    
    # Create JWT token
    token = create_jwt_token(user_id)
    
    user_doc.pop('password_hash', None)
    user_doc.pop('_id', None)
    
    return {
        "user": user_doc,
        "token": token
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    """Login with email and password"""
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc.get('password_hash', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create JWT token
    token = create_jwt_token(user_doc['user_id'])
    
    user_doc.pop('password_hash', None)
    user_doc.pop('_id', None)
    
    return {
        "user": user_doc,
        "token": token
    }

@api_router.post("/auth/google-session")
async def google_auth_session(request: Request, response: Response, x_session_id: str = Header(..., alias="X-Session-ID")):
    """Exchange Google OAuth session_id for user session"""
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    
    # Call Emergent Auth API
    async with httpx.AsyncClient() as client:
        headers = {"X-Session-ID": x_session_id}
        auth_response = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers=headers
        )
        
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session ID")
        
        auth_data = auth_response.json()
    
    # Check if user exists by email or google_id
    user_doc = await db.users.find_one({
        "$or": [
            {"email": auth_data['email']},
            {"google_id": auth_data['id']}
        ]
    })
    
    if user_doc:
        # Update user info if needed
        await db.users.update_one(
            {"user_id": user_doc['user_id']},
            {"$set": {
                "name": auth_data.get('name', user_doc.get('name')),
                "picture": auth_data.get('picture', user_doc.get('picture')),
                "google_id": auth_data['id']
            }}
        )
        user_id = user_doc['user_id']
    else:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = {
            "user_id": user_id,
            "email": auth_data['email'],
            "name": auth_data.get('name', 'User'),
            "picture": auth_data.get('picture'),
            "google_id": auth_data['id'],
            "student_id_image": None,
            "edu_email": None,
            "verified": False,
            "points": 0,
            "daily_check_in_streak": 0,
            "last_check_in_date": None,
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(new_user)
    
    # Create session
    session_token = auth_data['session_token']
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    }
    
    # Upsert session
    await db.user_sessions.update_one(
        {"session_token": session_token},
        {"$set": session_doc},
        upsert=True
    )
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
        path="/"
    )
    
    # Get updated user
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    
    return {
        "user": user_doc,
        "session_token": session_token
    }

@api_router.get("/auth/me")
async def get_me(request: Request, authorization: Optional[str] = Header(None)):
    """Get current user info"""
    user = await get_current_user(request, authorization)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response, authorization: Optional[str] = Header(None)):
    """Logout user"""
    session_token = request.cookies.get('session_token')
    if not session_token and authorization:
        if authorization.startswith('Bearer '):
            session_token = authorization.replace('Bearer ', '')
    
    if session_token:
        # Delete session
        await db.user_sessions.delete_one({"session_token": session_token})
        
        # Clear cookie
        response.delete_cookie(key="session_token", path="/")
    
    return {"message": "Logged out successfully"}

@api_router.post("/auth/verify-student")
async def verify_student(request: Request, verification: StudentVerification, authorization: Optional[str] = Header(None)):
    """Submit student verification documents"""
    user = await get_current_user(request, authorization)
    
    # Update user with verification info
    await db.users.update_one(
        {"user_id": user['user_id']},
        {"$set": {
            "student_id_image": verification.student_id_image,
            "edu_email": verification.edu_email,
            "verified": True  # Auto-verify for demo purposes
        }}
    )
    
    # Award bonus points for verification
    activity_id = f"activity_{uuid.uuid4().hex[:12]}"
    activity = {
        "activity_id": activity_id,
        "user_id": user['user_id'],
        "activity_type": "verification",
        "points_earned": 50,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.user_activities.insert_one(activity)
    
    # Update user points
    await db.users.update_one(
        {"user_id": user['user_id']},
        {"$inc": {"points": 50}}
    )
    
    return {"message": "Verification submitted successfully", "points_earned": 50}

# ==================== DISCOUNT ENDPOINTS ====================

@api_router.get("/discounts")
async def get_discounts(category: Optional[str] = None, search: Optional[str] = None):
    """Get all discounts with optional filtering"""
    query = {"is_active": True}
    
    if category:
        query["category"] = category
    
    if search:
        query["$or"] = [
            {"brand_name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    discounts = await db.discounts.find(query, {"_id": 0}).to_list(100)
    return discounts

@api_router.get("/discounts/categories")
async def get_categories():
    """Get all unique categories"""
    categories = await db.discounts.distinct("category")
    return categories

@api_router.get("/discounts/{discount_id}")
async def get_discount(discount_id: str):
    """Get single discount by ID"""
    discount = await db.discounts.find_one({"discount_id": discount_id}, {"_id": 0})
    if not discount:
        raise HTTPException(status_code=404, detail="Discount not found")
    return discount

# ==================== USER FAVORITES ====================

@api_router.get("/user/favorites")
async def get_favorites(request: Request, authorization: Optional[str] = Header(None)):
    """Get user's favorite discounts"""
    user = await get_current_user(request, authorization)
    
    # Get favorite IDs
    favorites = await db.user_favorites.find({"user_id": user['user_id']}, {"_id": 0}).to_list(100)
    favorite_ids = [f['discount_id'] for f in favorites]
    
    # Get discount details
    if not favorite_ids:
        return []
    
    discounts = await db.discounts.find(
        {"discount_id": {"$in": favorite_ids}},
        {"_id": 0}
    ).to_list(100)
    
    return discounts

@api_router.post("/user/favorites/{discount_id}")
async def add_favorite(request: Request, discount_id: str, authorization: Optional[str] = Header(None)):
    """Add discount to favorites"""
    user = await get_current_user(request, authorization)
    
    # Check if already favorited
    existing = await db.user_favorites.find_one({
        "user_id": user['user_id'],
        "discount_id": discount_id
    })
    
    if existing:
        return {"message": "Already in favorites"}
    
    # Add to favorites
    favorite_id = f"favorite_{uuid.uuid4().hex[:12]}"
    favorite = {
        "favorite_id": favorite_id,
        "user_id": user['user_id'],
        "discount_id": discount_id,
        "saved_at": datetime.now(timezone.utc)
    }
    await db.user_favorites.insert_one(favorite)
    
    return {"message": "Added to favorites"}

@api_router.delete("/user/favorites/{discount_id}")
async def remove_favorite(request: Request, discount_id: str, authorization: Optional[str] = Header(None)):
    """Remove discount from favorites"""
    user = await get_current_user(request, authorization)
    
    result = await db.user_favorites.delete_one({
        "user_id": user['user_id'],
        "discount_id": discount_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Favorite not found")
    
    return {"message": "Removed from favorites"}

# ==================== GAMIFICATION ====================

@api_router.post("/gamification/check-in")
async def daily_check_in(request: Request, authorization: Optional[str] = Header(None)):
    """Perform daily check-in"""
    user = await get_current_user(request, authorization)
    
    today = datetime.now(timezone.utc).date().isoformat()
    
    # Check if already checked in today
    existing_check_in = await db.daily_check_ins.find_one({
        "user_id": user['user_id'],
        "check_in_date": today
    })
    
    if existing_check_in:
        return {
            "message": "Already checked in today",
            "points_earned": 0,
            "streak": user.get('daily_check_in_streak', 0),
            "total_points": user.get('points', 0)
        }
    
    # Calculate streak
    last_check_in = user.get('last_check_in_date')
    yesterday = (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()
    
    if last_check_in == yesterday:
        # Continue streak
        new_streak = user.get('daily_check_in_streak', 0) + 1
    else:
        # Start new streak
        new_streak = 1
    
    # Calculate points (base 10, bonus 50 for 7-day streak)
    points_earned = 10
    if new_streak % 7 == 0:
        points_earned += 50
    
    # Create check-in record
    check_in_id = f"checkin_{uuid.uuid4().hex[:12]}"
    check_in = {
        "check_in_id": check_in_id,
        "user_id": user['user_id'],
        "check_in_date": today,
        "points_earned": points_earned,
        "streak_count": new_streak,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.daily_check_ins.insert_one(check_in)
    
    # Create activity record
    activity_id = f"activity_{uuid.uuid4().hex[:12]}"
    activity = {
        "activity_id": activity_id,
        "user_id": user['user_id'],
        "activity_type": "check_in",
        "points_earned": points_earned,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.user_activities.insert_one(activity)
    
    # Update user
    new_points = user.get('points', 0) + points_earned
    await db.users.update_one(
        {"user_id": user['user_id']},
        {"$set": {
            "points": new_points,
            "daily_check_in_streak": new_streak,
            "last_check_in_date": today
        }}
    )
    
    return {
        "message": "Check-in successful!",
        "points_earned": points_earned,
        "streak": new_streak,
        "total_points": new_points,
        "bonus_awarded": points_earned > 10
    }

@api_router.post("/gamification/view-offer/{discount_id}")
async def record_view_offer(request: Request, discount_id: str, authorization: Optional[str] = Header(None)):
    """Record viewing an offer (earn 1 point)"""
    user = await get_current_user(request, authorization)
    
    # Check if already viewed today
    today = datetime.now(timezone.utc).date()
    existing = await db.user_activities.find_one({
        "user_id": user['user_id'],
        "discount_id": discount_id,
        "activity_type": "view_offer",
        "timestamp": {"$gte": datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)}
    })
    
    if existing:
        return {"message": "Already viewed today", "points_earned": 0}
    
    # Create activity
    activity_id = f"activity_{uuid.uuid4().hex[:12]}"
    activity = {
        "activity_id": activity_id,
        "user_id": user['user_id'],
        "activity_type": "view_offer",
        "discount_id": discount_id,
        "points_earned": 1,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.user_activities.insert_one(activity)
    
    # Update points
    await db.users.update_one(
        {"user_id": user['user_id']},
        {"$inc": {"points": 1}}
    )
    
    return {"message": "Points earned", "points_earned": 1}

@api_router.post("/gamification/use-offer/{discount_id}")
async def record_use_offer(request: Request, discount_id: str, authorization: Optional[str] = Header(None)):
    """Record using an offer (earn discount-specific points)"""
    user = await get_current_user(request, authorization)
    
    # Get discount
    discount = await db.discounts.find_one({"discount_id": discount_id}, {"_id": 0})
    if not discount:
        raise HTTPException(status_code=404, detail="Discount not found")
    
    points_earned = discount.get('points_reward', 5)
    
    # Create activity
    activity_id = f"activity_{uuid.uuid4().hex[:12]}"
    activity = {
        "activity_id": activity_id,
        "user_id": user['user_id'],
        "activity_type": "use_offer",
        "discount_id": discount_id,
        "points_earned": points_earned,
        "timestamp": datetime.now(timezone.utc)
    }
    await db.user_activities.insert_one(activity)
    
    # Update points
    await db.users.update_one(
        {"user_id": user['user_id']},
        {"$inc": {"points": points_earned}}
    )
    
    return {"message": "Offer used! Points earned", "points_earned": points_earned}

@api_router.get("/gamification/leaderboard")
async def get_leaderboard():
    """Get top users by points"""
    users = await db.users.find(
        {},
        {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "points": 1}
    ).sort("points", -1).limit(10).to_list(10)
    
    return users

@api_router.get("/user/activities")
async def get_user_activities(request: Request, authorization: Optional[str] = Header(None)):
    """Get user's activity history"""
    user = await get_current_user(request, authorization)
    
    activities = await db.user_activities.find(
        {"user_id": user['user_id']},
        {"_id": 0}
    ).sort("timestamp", -1).limit(50).to_list(50)
    
    return activities

# ==================== ROOT & STARTUP ====================

@api_router.get("/")
async def root():
    return {"message": "Student Discount API", "version": "1.0.0"}

@app.on_event("startup")
async def startup_event():
    await initialize_mock_data()
    logging.info("Server started and mock data initialized")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
