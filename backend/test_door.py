import socket
import struct
import time

DEVICE_IP = "192.168.1.100"
DEVICE_PORT = 7000

def send_and_parse(cmd_hex):
    """Отправляет команду и возвращает распаршенное состояние"""
    cmd = bytes.fromhex(cmd_hex)
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.connect((DEVICE_IP, DEVICE_PORT))
    sock.send(cmd)
    sock.settimeout(2)
    response = sock.recv(1024)
    sock.close()
    
    # Парсим ответ (как в прошлый раз)
    return parse_state_response(response)

def parse_state_response(data):
    """Парсит StateResponse из Protobuf"""
    i = 0
    result = {}
    
    # Ищем вложенное сообщение state (tag=2)
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 2:  # length-delimited
            length = 0
            shift = 0
            while i < len(data):
                b = data[i]
                i += 1
                length |= (b & 0x7F) << shift
                if (b & 0x80) == 0:
                    break
                shift += 7
            
            if tag == 2:  # поле state
                return parse_state_fields(data[i:i+length])
            i += length
    return result

def parse_state_fields(data):
    """Парсит поля StateResponse"""
    i = 0
    result = {}
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 0:  # varint (enum/bool)
            value = 0
            shift = 0
            while i < len(data):
                b = data[i]
                i += 1
                value |= (b & 0x7F) << shift
                if (b & 0x80) == 0:
                    break
                shift += 7
            result[tag] = value
        elif wire_type == 5:  # float
            value = struct.unpack('<f', data[i:i+4])[0]
            i += 4
            result[tag] = value
    
    return result

print("=== УПРАВЛЕНИЕ ДВЕРЬЮ ===\n")

# 1. Проверяем текущее состояние
print("1. Получаем текущее состояние...")
state = send_and_parse("1001")  # GetState
print(f"   Свет: {'ON' if state.get(1) == 1 else 'OFF'}")
print(f"   Дверь: {'OPEN' if state.get(2) == 1 else 'CLOSED'}")
print(f"   Канал 1: {'ON' if state.get(3) == 1 else 'OFF'}")
print(f"   Канал 2: {'ON' if state.get(4) == 1 else 'OFF'}")
print()

# 2. Открываем дверь
print("2. ОТКРЫВАЕМ дверь...")
state = send_and_parse("1a020802")  # DoorLockOpen (2)
print(f"   Дверь стала: {'OPEN' if state.get(2) == 1 else 'CLOSED'}")
time.sleep(1)

# 3. Закрываем дверь
print("3. ЗАКРЫВАЕМ дверь...")
state = send_and_parse("1a020803")  # DoorLockClose (3)
print(f"   Дверь стала: {'OPEN' if state.get(2) == 1 else 'CLOSED'}")
time.sleep(1)

# 4. Ещё раз открываем
print("4. Снова ОТКРЫВАЕМ...")
state = send_and_parse("1a020802")
print(f"   Дверь стала: {'OPEN' if state.get(2) == 1 else 'CLOSED'}")
time.sleep(1)

# 5. Финальная проверка
print("\n5. Финальное состояние:")
state = send_and_parse("1001")
print(f"   Свет: {'ON' if state.get(1) == 1 else 'OFF'}")
print(f"   Дверь: {'OPEN' if state.get(2) == 1 else 'CLOSED'}")
print(f"   Канал 1: {'ON' if state.get(3) == 1 else 'OFF'}")
print(f"   Канал 2: {'ON' if state.get(4) == 1 else 'OFF'}")

print("\n=== СЛУШАЙТЕ ЩЕЛЧКИ ===")