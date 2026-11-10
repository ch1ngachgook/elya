import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import uuid
from datetime import datetime, timedelta
import random

async def init_rooms():
    client = AsyncIOMotorClient('mongodb://localhost:27017')
    db = client['elya_db']
    
    # Очищаем старые комнаты
    await db.rooms.delete_many({})
    await db.room_status.delete_many({})
    print("🗑️ Старые комнаты удалены")
    
    # Создаем комнаты
    rooms = []
    
    # Описания комнат
    descriptions = {
        1: "Стандартный номер с видом во двор. Идеален для деловых поездок.",
        2: "Улучшенный номер с видом на бассейн. Просторная ванная комната.",
        3: "Комфортабельный номер с современным ремонтом. Есть рабочая зона.",
        4: "Семейный номер с двумя отдельными спальнями. Подходит для семей с детьми.",
        5: "Люкс с панорамным видом на город. Включает гостиную зону.",
        6: "Президентский люкс с джакузи и отдельной террасой.",
        7: "Номер для длительного проживания. Полностью оборудованная кухня.",
        8: "Эконом номер с минимальным набором удобств. Отличный вариант для бюджетных путешественников.",
        9: "Бизнес-люкс с рабочей зоной и доступом в бизнес-зал.",
        10: "Романтический номер с видом на закат. Включен завтрак в номер."
    }
    
    # Удобства
    features_list = [
        ["WiFi", "TV", "Кондиционер"],
        ["WiFi", "TV", "Кондиционер", "Мини-бар"],
        ["WiFi", "TV", "Кондиционер", "Халат", "Тапочки"],
        ["WiFi", "TV", "Кондиционер", "Детская кровать", "Игрушки"],
        ["WiFi", "TV", "Кондиционер", "Джакузи", "Балкон", "Гостиная"],
        ["WiFi", "TV", "Кондиционер", "Джакузи", "Терраса", "Сауна", "Кухня"],
        ["WiFi", "TV", "Кондиционер", "Полная кухня", "Стиральная машина"],
        ["WiFi", "TV", "Кондиционер"],
        ["WiFi", "TV", "Кондиционер", "Рабочая зона", "Доступ в бизнес-зал"],
        ["WiFi", "TV", "Кондиционер", "Вид на закат", "Завтрак"]
    ]
    
    # Создаем комнаты
    for floor in range(1, 5):  # 4 этажа
        for num in range(1, 6):  # 5 комнат на этаже
            room_number = f"{floor}{num:02d}"
            room_id = str(uuid.uuid4())
            
            # Определяем статус случайно
            statuses = ["available", "available", "available", "occupied", "maintenance", "cleaning"]
            weights = [0.6, 0.1, 0.05, 0.15, 0.05, 0.05]  # 60% свободны
            
            room_status = random.choices(statuses, weights=weights)[0]
            
            # Цена зависит от этажа и номера
            base_price = 100 + floor * 30
            price = base_price + (num * 10)
            
            # Выбираем описание и удобства
            desc_idx = min(floor - 1, 9)
            
            room = {
                "id": room_id,
                "room_number": room_number,
                "floor": floor,
                "price_per_night": price,
                "description": descriptions.get(desc_idx + 1, descriptions[1]),
                "status": room_status,
                "features": random.choice(features_list)
            }
            
            await db.rooms.insert_one(room)
            print(f"✅ Добавлена комната {room_number} (этаж {floor}, цена {price}₽, статус: {room_status})")
            
            # Создаем статус для комнаты
            room_status_data = {
                "room_id": room_id,
                "light": random.choice(["on", "off"]),
                "ac": random.choice(["on", "off"]),
                "door_locked": True,
                "temperature": round(random.uniform(20.5, 25.5), 1),
                "humidity": round(random.uniform(45, 70), 1),
                "last_updated": datetime.utcnow()
            }
            await db.room_status.insert_one(room_status_data)
    
    # Проверяем результат
    count = await db.rooms.count_documents({})
    print(f"\n📊 Итого комнат в БД: {count}")
    
    client.close()
    print("\n🎉 Инициализация завершена!")

if __name__ == "__main__":
    asyncio.run(init_rooms())