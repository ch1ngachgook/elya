import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import uuid
from datetime import datetime

async def add_rooms():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['elya_db']
    
    # Очищаем старые комнаты
    await db.rooms.delete_many({})
    await db.room_status.delete_many({})
    print("🗑️ Старые комнаты удалены")
    
    # Создаем новые комнаты
    rooms = [
        {
            "id": str(uuid.uuid4()),
            "room_number": "101",
            "floor": 1,
            "price_per_night": 150.0,
            "description": "Стандартный номер",
            "status": "available",
            "features": ["WiFi", "TV"]
        },
        {
            "id": str(uuid.uuid4()),
            "room_number": "102",
            "floor": 1,
            "price_per_night": 180.0,
            "description": "Улучшенный номер",
            "status": "available",
            "features": ["WiFi", "TV", "Мини-бар"]
        }
    ]
    
    for room in rooms:
        await db.rooms.insert_one(room)
        print(f"✅ Комната {room['room_number']} добавлена")
        
        # Добавляем статус для каждой комнаты
        status = {
            "room_id": room['id'],
            "light": "off",
            "ac": "off",
            "door_locked": True,
            "temperature": 22.5,
            "humidity": 65.0,
            "last_updated": datetime.utcnow()
        }
        await db.room_status.insert_one(status)
        print(f"   ✅ Статус для комнаты {room['room_number']} создан")
    
    # Проверяем результат
    count = await db.rooms.count_documents({})
    print(f"\n📊 Итого комнат в БД: {count}")
    
    client.close()

asyncio.run(add_rooms())