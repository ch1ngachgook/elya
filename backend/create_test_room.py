import requests
import json

# Сначала логинимся как админ
login_data = {
    "email": "admin@example.com",  # Ваш email админа
    "password": "admin123"  # Ваш пароль
}

# Если у вас нет админа, создайте его сначала
# или используйте любой существующий аккаунт

response = requests.post("http://localhost:8000/api/login", json=login_data)
if response.status_code == 200:
    token = response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    # Создаем тестовую комнату
    room_data = {
        "room_number": "101",
        "floor": 1,
        "price_per_night": 150.0,
        "description": "Тестовая комната с управлением",
        "features": ["WiFi", "TV", "Кондиционер", "Умный свет"]
    }
    
    response = requests.post(
        "http://localhost:8000/api/rooms", 
        json=room_data,
        headers=headers
    )
    
    if response.status_code == 200:
        room = response.json()
        print(f"✅ Комната создана!")
        print(f"   ID: {room['id']}")
        print(f"   Номер: {room['room_number']}")
        print(f"   Статус: {room['status']}")
        
        # Создаем бронирование для этой комнаты (чтобы текущий пользователь мог ей управлять)
        booking_data = {
            "room_id": room['id'],
            "check_in_date": "2026-05-01T00:00:00",
            "check_out_date": "2026-05-10T00:00:00"
        }
        
        response = requests.post(
            "http://localhost:8000/api/bookings",
            json=booking_data,
            headers=headers
        )
        
        if response.status_code == 200:
            print(f"✅ Бронирование создано!")
            print(f"   Теперь вы можете управлять комнатой {room['room_number']}")
        else:
            print(f"❌ Ошибка бронирования: {response.text}")
    else:
        print(f"❌ Ошибка создания комнаты: {response.text}")
else:
    print(f"❌ Ошибка логина: {response.text}")
    print("Сначала создайте пользователя-админа через регистрацию")