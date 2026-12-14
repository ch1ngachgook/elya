from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request, UploadFile, File
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import boto3
from botocore.client import Config
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import jwt
from enum import Enum
from device_controller import DeviceController

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'elya_db')]

SECRET_KEY = "hotel_access_management_secret_key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/token")

app = FastAPI()
api_router = APIRouter(prefix="/api")

s3_client = boto3.client(
    's3',
    endpoint_url=os.environ.get('AWS_ENDPOINT_URL', 'http://localhost:4566'),
    aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID', 'test'),
    aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY', 'test'),
    region_name='us-east-1',
    config=Config(signature_version='s3v4')
)

BUCKET_NAME = 'hotel-rooms-images'

@app.on_event("startup")
def create_bucket():
    try:
        s3_client.create_bucket(Bucket=BUCKET_NAME)
        print(f"Bucket {BUCKET_NAME} created")
    except s3_client.exceptions.BucketAlreadyExists:
        print(f"Bucket {BUCKET_NAME} already exists")
    except Exception as e:
        print(f"Error creating bucket: {e}")

# Инициализация контроллера устройства
device_controller = DeviceController()

# ========== ENUMS ==========
class RoomStatusEnum(str, Enum):
    AVAILABLE = "available"
    OCCUPIED = "occupied"
    MAINTENANCE = "maintenance"
    CLEANING = "cleaning"

class UserRole(str, Enum):
    GUEST = "guest"
    ADMIN = "admin"

class LightStatus(str, Enum):
    ON = "on"
    OFF = "off"

class ACStatus(str, Enum):
    ON = "on"
    OFF = "off"

# ========== MODELS ==========
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    hashed_password: str
    role: UserRole
    created_at: datetime = Field(default_factory=datetime.utcnow)
    phone: Optional[str] = Field(default="")
    passport: Optional[str] = Field(default="")

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole = UserRole.GUEST

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: UserRole
    phone: Optional[str] = ""
    passport: Optional[str] = ""

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    passport: Optional[str] = None

class Room(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_number: str
    floor: int
    photos: List[str] = []
    price_per_night: float
    description: str
    status: RoomStatusEnum = RoomStatusEnum.AVAILABLE
    features: List[str] = []

class RoomCreate(BaseModel):
    room_number: str
    floor: int
    price_per_night: float
    description: str
    features: List[str] = []

class RoomStatusModel(BaseModel):
    light: LightStatus = LightStatus.OFF
    ac: ACStatus = ACStatus.OFF
    room_id: str
    temperature: Optional[float] = 22.5
    humidity: Optional[float] = 65.0
    door_locked: bool = True
    last_updated: datetime = Field(default_factory=datetime.utcnow)

class Booking(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    user_id: str
    check_in_date: datetime
    check_out_date: datetime
    created_at: datetime = Field(default_factory=datetime.utcnow)
    status: str = "active"  # ИЗМЕНЕНО: теперь активные бронирования
    payment_status: str = "pending"
    payment_id: Optional[str] = None
    amount: float = 0.0
    booking_stages: List[str] = ["created"]

class BookingCreate(BaseModel):
    room_id: str
    check_in_date: datetime
    check_out_date: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class LightControlRequest(BaseModel):
    status: str  # "on" или "off"

# ========== ВРЕМЕННЫЕ ФУНКЦИИ (без bcrypt) ==========
def verify_password(plain_password, hashed_password):
    return plain_password == hashed_password

def get_password_hash(password):
    return password

async def get_user_by_email(email: str):
    user = await db.users.find_one({"email": email})
    if user:
        return User(**user)
    return None

async def authenticate_user(email: str, password: str):
    user = await get_user_by_email(email)
    if not user:
        return False
    if not verify_password(password, user.hashed_password):
        return False
    return user

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = TokenData(email=email)
    except jwt.PyJWTError:
        raise credentials_exception
    user = await get_user_by_email(email=token_data.email)
    if user is None:
        raise credentials_exception
    return user

async def get_current_active_user(current_user: User = Depends(get_current_user)):
    return current_user

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this resource"
        )
    return current_user

async def find_room_by_identifier(identifier: str):
    """Найти комнату по номеру или UUID"""
    room = await db.rooms.find_one({"room_number": identifier})
    if not room:
        room = await db.rooms.find_one({"id": identifier})
    return room

# ========== ROUTES ==========
@api_router.post("/users", response_model=UserResponse)
async def create_user(user: UserCreate):
    existing_user = await get_user_by_email(user.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    hashed_password = get_password_hash(user.password)
    user_data = User(
        email=user.email,
        full_name=user.full_name,
        hashed_password=hashed_password,
        role=user.role,
        phone="",
        passport=""
    )
    
    user_dict = user_data.dict()
    await db.users.insert_one(user_dict)
    
    return UserResponse(
        id=user_data.id,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        phone=user_data.phone,
        passport=user_data.passport
    )

@api_router.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.post("/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await authenticate_user(user_data.email, user_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/users/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_active_user)):
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        role=current_user.role,
        phone=current_user.phone or "",
        passport=current_user.passport or ""
    )

@api_router.put("/users/me", response_model=UserResponse)
async def update_current_user(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user)
):
    """Обновление данных текущего пользователя"""
    # Разрешенные поля для обновления
    update_data = {}
    
    if user_update.full_name is not None:
        update_data["full_name"] = user_update.full_name
    if user_update.phone is not None:
        update_data["phone"] = user_update.phone
    if user_update.passport is not None:
        update_data["passport"] = user_update.passport
    
    if update_data:
        await db.users.update_one(
            {"id": current_user.id},
            {"$set": update_data}
        )
    
    # Возвращаем обновленного пользователя
    updated_user = await db.users.find_one({"id": current_user.id})
    return UserResponse(
        id=updated_user["id"],
        email=updated_user["email"],
        full_name=updated_user["full_name"],
        role=updated_user["role"],
        phone=updated_user.get("phone", ""),
        passport=updated_user.get("passport", "")
    )

@api_router.post("/rooms", response_model=Room)
async def create_room(room: RoomCreate, current_user: User = Depends(get_admin_user)):
    existing_room = await db.rooms.find_one({"room_number": room.room_number})
    if existing_room:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Room number already exists"
        )
    
    room_data = Room(
        room_number=room.room_number,
        floor=room.floor,
        price_per_night=room.price_per_night,
        description=room.description,
        features=room.features
    )
    
    room_dict = room_data.dict()
    await db.rooms.insert_one(room_dict)
    
    room_status = RoomStatusModel(room_id=room_data.id)
    await db.room_status.insert_one(room_status.dict())
    
    return room_data

@api_router.get("/rooms", response_model=List[Room])
async def get_rooms():
    rooms = await db.rooms.find().to_list(1000)
    return [Room(**room) for room in rooms]

@api_router.post("/rooms/{room_id}/upload-photo")
async def upload_room_photo(room_id: str, file: UploadFile = File(...)):
    room = await db.rooms.find_one({"id": room_id})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    file_extension = file.filename.split(".")[-1]
    file_key = f"rooms/{room_id}/{uuid.uuid4()}.{file_extension}"
    
    try:
        s3_client.upload_fileobj(
            file.file,
            BUCKET_NAME,
            file_key,
            ExtraArgs={
                "ContentType": file.content_type,
                "ACL": "public-read"
            }
        )
        
        file_url = f"http://localhost:4566/{BUCKET_NAME}/{file_key}"
        
        await db.rooms.update_one(
            {"id": room_id},
            {"$push": {"photos": file_url}}
        )
        
        return {"message": "File uploaded successfully", "url": file_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/rooms/{room_id}", response_model=Room)
async def get_room(room_id: str):
    room = await db.rooms.find_one({"id": room_id})
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )
    return Room(**room)

@api_router.put("/rooms/{room_id}", response_model=Room)
async def update_room(room_id: str, room: RoomCreate, current_user: User = Depends(get_admin_user)):
    existing_room = await db.rooms.find_one({"id": room_id})
    if not existing_room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )
    
    updated_room = Room(
        id=room_id,
        room_number=room.room_number,
        floor=room.floor,
        price_per_night=room.price_per_night,
        description=room.description,
        features=room.features,
        status=existing_room["status"]
    )
    
    await db.rooms.update_one(
        {"id": room_id},
        {"$set": updated_room.dict()}
    )
    
    return updated_room

@api_router.put("/rooms/{room_id}/status", response_model=Room)
async def update_room_status(room_id: str, status: RoomStatusEnum, current_user: User = Depends(get_admin_user)):
    existing_room = await db.rooms.find_one({"id": room_id})
    if not existing_room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )
    
    await db.rooms.update_one(
        {"id": room_id},
        {"$set": {"status": status.value}}
    )
    
    existing_room["status"] = status.value
    return Room(**existing_room)

# ========== БРОНИРОВАНИЯ - ИСПРАВЛЕНО ==========
@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking: BookingCreate, current_user: User = Depends(get_current_active_user)):
    room = await db.rooms.find_one({"id": booking.room_id})
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )
    
    if room["status"] != RoomStatusEnum.AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Room is not available for booking"
        )
    
    booking_data = Booking(
        room_id=booking.room_id,
        user_id=current_user.id,
        check_in_date=booking.check_in_date,
        check_out_date=booking.check_out_date,
        status="active"  # ИЗМЕНЕНО: создаем активное бронирование
    )
    
    booking_dict = booking_data.dict()
    await db.bookings.insert_one(booking_dict)
    
    await db.rooms.update_one(
        {"id": booking.room_id},
        {"$set": {"status": RoomStatusEnum.OCCUPIED}}
    )
    
    return booking_data

@api_router.get("/bookings", response_model=List[Booking])
async def get_bookings(current_user: User = Depends(get_current_active_user)):
    if current_user.role == UserRole.ADMIN:
        bookings = await db.bookings.find().to_list(1000)
    else:
        bookings = await db.bookings.find({"user_id": current_user.id}).to_list(1000)
    
    return [Booking(**booking) for booking in bookings]

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str, current_user: User = Depends(get_current_active_user)):
    booking = await db.bookings.find_one({"id": booking_id})
    
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found"
        )
    
    if current_user.role != UserRole.ADMIN and booking["user_id"] != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this booking"
        )
    
    return Booking(**booking)

@api_router.put("/bookings/{booking_id}/cancel", response_model=Booking)
async def cancel_booking(booking_id: str, current_user: User = Depends(get_current_active_user)):
    booking = await db.bookings.find_one({"id": booking_id})
    
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found"
        )
    
    if current_user.role != UserRole.ADMIN and booking["user_id"] != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to cancel this booking"
        )
    
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": "cancelled"}}
    )
    
    await db.rooms.update_one(
        {"id": booking["room_id"]},
        {"$set": {"status": RoomStatusEnum.AVAILABLE}}
    )
    
    booking["status"] = "cancelled"
    return Booking(**booking)

# ========== УНИВЕРСАЛЬНЫЕ ЭНДПОИНТЫ (работают с номером комнаты ИЛИ UUID) ==========

@api_router.get("/room-status-by-number/{identifier}")
async def get_room_status_by_identifier(identifier: str):
    """Получить статус комнаты по номеру ИЛИ UUID"""
    room = await find_room_by_identifier(identifier)
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {identifier} not found")
    
    room_number = room["room_number"]
    room_id = room["id"]
    
    room_status = await db.room_status.find_one({"room_id": room_id})
    if not room_status:
        room_status = {
            "room_id": room_id,
            "light": "off",
            "ac": "off",
            "door_locked": True,
            "temperature": 22.5,
            "humidity": 65.0,
            "last_updated": datetime.utcnow()
        }
    
    return {
        "room_number": room_number,
        "room_id": room_id,
        "light": room_status.get("light", "off"),
        "ac": room_status.get("ac", "off"),
        "door_locked": room_status.get("door_locked", True),
        "temperature": room_status.get("temperature", 22.5),
        "humidity": room_status.get("humidity", 65.0),
        "last_updated": room_status.get("last_updated", datetime.utcnow()).isoformat()
    }

@api_router.put("/room-status-by-number/{identifier}/light")
async def update_light_by_identifier(identifier: str, request: LightControlRequest):
    """Управление светом по номеру комнаты ИЛИ UUID (принимает JSON {"status": "on/off"})"""
    room = await find_room_by_identifier(identifier)
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {identifier} not found")
    
    room_number = room["room_number"]
    room_id = room["id"]
    
    # Преобразуем строку в enum
    if request.status == "on":
        light_status = LightStatus.ON
    elif request.status == "off":
        light_status = LightStatus.OFF
    else:
        raise HTTPException(status_code=422, detail="status must be 'on' or 'off'")
    
    # Отправляем команду на устройство
    success, response = await device_controller.toggle_light(light_status == LightStatus.ON)
    
    if not success:
        logger.error(f"Failed to control light for room {room_number}: {response}")
    
    # Обновляем статус в БД
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"light": light_status, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    logger.info(f"Light {light_status.value} in room {room_number}")
    
    return {"status": "success", "light": light_status.value, "room_number": room_number}

@api_router.put("/room-status-by-number/{identifier}/ac")
async def update_ac_by_identifier(identifier: str, request: dict):
    """Управление кондиционером по номеру комнаты ИЛИ UUID"""
    ac_status_str = request.get("status")
    
    if ac_status_str not in ["on", "off"]:
        raise HTTPException(status_code=422, detail="status must be 'on' or 'off'")
    
    ac_status = ACStatus.ON if ac_status_str == "on" else ACStatus.OFF
    
    room = await find_room_by_identifier(identifier)
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {identifier} not found")
    
    room_number = room["room_number"]
    room_id = room["id"]
    
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"ac": ac_status, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    return {"status": "success", "ac": ac_status.value, "room_number": room_number}

@api_router.post("/door-control-by-number/{identifier}/unlock")
async def unlock_door_by_identifier(identifier: str):
    """Открыть дверь по номеру комнаты ИЛИ UUID"""
    room = await find_room_by_identifier(identifier)
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {identifier} not found")
    
    room_number = room["room_number"]
    room_id = room["id"]
    
    success, response = await device_controller.toggle_door(unlock=True)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to unlock door: {response}"
        )
    
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"door_locked": False, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    logger.info(f"Door unlocked in room {room_number}")
    
    return {"status": "success", "message": f"Door {room_number} unlocked"}

@api_router.post("/door-control-by-number/{identifier}/lock")
async def lock_door_by_identifier(identifier: str):
    """Закрыть дверь по номеру комнаты ИЛИ UUID"""
    room = await find_room_by_identifier(identifier)
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {identifier} not found")
    
    room_number = room["room_number"]
    room_id = room["id"]
    
    success, response = await device_controller.toggle_door(unlock=False)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to lock door: {response}"
        )
    
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"door_locked": True, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    logger.info(f"Door locked in room {room_number}")
    
    return {"status": "success", "message": f"Door {room_number} locked"}

# ========== ТЕСТОВЫЙ ЭНДПОИНТ ==========

@api_router.post("/test-light/{room_number}")
async def test_light(room_number: str):
    """Тестовый эндпоинт для проверки работы с устройством"""
    room = await db.rooms.find_one({"room_number": room_number})
    if not room:
        raise HTTPException(status_code=404, detail=f"Room {room_number} not found")
    
    # Пробуем включить свет
    success, response = await device_controller.toggle_light(True)
    
    return {
        "room_number": room_number,
        "success": success,
        "device_response": response.hex() if response else None
    }

# ========== СТАРЫЕ ЭНДПОИНТЫ ДЛЯ ОБРАТНОЙ СОВМЕСТИМОСТИ ==========

@api_router.get("/room-status/{room_id}", response_model=RoomStatusModel)
async def get_room_control_status(room_id: str):
    room_status = await db.room_status.find_one({"room_id": room_id})
    if not room_status:
        room_status = RoomStatusModel(room_id=room_id)
        await db.room_status.insert_one(room_status.dict())
        return room_status
    
    return RoomStatusModel(**room_status)

@api_router.get("/room-state/{room_id}")
async def get_room_state(room_id: str):
    room_status = await db.room_status.find_one({"room_id": room_id})
    
    if not room_status:
        room_status = {
            "room_id": room_id,
            "light": "off",
            "ac": "off",
            "door_locked": True,
            "temperature": 22.5,
            "humidity": 65.0,
            "last_updated": datetime.utcnow()
        }
    
    return {
        "room_id": room_id,
        "light": room_status.get("light", "off"),
        "ac": room_status.get("ac", "off"),
        "door": "locked" if room_status.get("door_locked", True) else "unlocked",
        "temperature": room_status.get("temperature", 22.5),
        "humidity": room_status.get("humidity", 65.0),
        "last_updated": room_status.get("last_updated", datetime.utcnow()).isoformat()
    }

@api_router.put("/room-status/{room_id}/light", response_model=RoomStatusModel)
async def update_room_light(room_id: str, light_status: LightStatus):
    success, response = await device_controller.toggle_light(light_status == LightStatus.ON)
    
    if not success:
        logger.error(f"Failed to control light for room {room_id}: {response}")
    
    room_status = await db.room_status.find_one({"room_id": room_id})
    if not room_status:
        room_status = RoomStatusModel(room_id=room_id, light=light_status)
        await db.room_status.insert_one(room_status.dict())
    else:
        await db.room_status.update_one(
            {"room_id": room_id},
            {"$set": {"light": light_status, "last_updated": datetime.utcnow()}}
        )
    
    logger.info(f"Light {light_status.value} in room {room_id}")
    
    return RoomStatusModel(**room_status)

@api_router.put("/room-status/{room_id}/ac", response_model=RoomStatusModel)
async def update_room_ac(room_id: str, ac_status: ACStatus):
    room_status = await db.room_status.find_one({"room_id": room_id})
    if not room_status:
        room_status = RoomStatusModel(room_id=room_id, ac=ac_status)
        await db.room_status.insert_one(room_status.dict())
    else:
        await db.room_status.update_one(
            {"room_id": room_id},
            {"$set": {"ac": ac_status, "last_updated": datetime.utcnow()}}
        )
    
    return RoomStatusModel(**room_status)

@api_router.post("/door-control/{room_id}/unlock")
async def unlock_door(room_id: str):
    success, response = await device_controller.toggle_door(unlock=True)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to unlock door: {response}"
        )
    
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"door_locked": False, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    logger.info(f"Door unlocked in room {room_id}")
    
    return {"status": "success", "message": "Door unlocked successfully"}

@api_router.post("/door-control/{room_id}/lock")
async def lock_door(room_id: str):
    success, response = await device_controller.toggle_door(unlock=False)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to lock door: {response}"
        )
    
    await db.room_status.update_one(
        {"room_id": room_id},
        {"$set": {"door_locked": True, "last_updated": datetime.utcnow()}},
        upsert=True
    )
    
    logger.info(f"Door locked in room {room_id}")
    
    return {"status": "success", "message": "Door locked successfully"}

@api_router.get("/")
async def root():
    return {"message": "Welcome to Hotel Access Management API"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)