import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def clear_bookings():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['elya_db']
    
    # Удаляем все бронирования
    result = await db.bookings.delete_many({})
    print(f"🗑️ Удалено бронирований: {result.deleted_count}")
    
    # Обновляем статусы комнат на "available"
    result = await db.rooms.update_many(
        {},
        {"$set": {"status": "available"}}
    )
    print(f"✅ Обновлено комнат: {result.modified_count}")
    
    # Проверяем результат
    rooms = await db.rooms.find().to_list(10)
    print("\n📋 Текущие комнаты:")
    for room in rooms:
        print(f"   Номер {room['room_number']}: статус = {room['status']}")
    
    client.close()

asyncio.run(clear_bookings())