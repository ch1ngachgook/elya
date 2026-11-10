import socket
import struct

HOST = "192.168.1.100"
PORT = 7000

def get_status():
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.connect((HOST, PORT))
    sock.sendall(b'\x1a\x00')
    resp = sock.recv(1024)
    sock.close()
    return resp

def parse_sensors(data):
    print(f"Получено {len(data)} байт: {data.hex()}\n")
    print("=== ПОИСК ДАТЧИКОВ ===\n")
    
    # Ищем float значения (байты 0x2d, 0x35, 0x47 — это field markers)
    i = 0
    while i < len(data) - 4:
        # field 5 (0x2d) — обычно float32
        if data[i] == 0x2d and i + 4 < len(data):
            temp = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"🌡️ Датчик 1 (0x2d): {temp:.2f}°C")
            i += 5
            continue
        
        # field 6 (0x35) — ещё один float
        if data[i] == 0x35 and i + 4 < len(data):
            val = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"💧 Датчик 2 (0x35): {val:.2f} (возможно влажность %)")
            i += 5
            continue
        
        # field 7 (0x47) — ещё один float
        if data[i] == 0x47 and i + 4 < len(data):
            val = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"📊 Датчик 3 (0x47): {val:.2f} (возможно давление)")
            i += 5
            continue
        
        # field 8 (0x55) — возможно ещё один датчик
        if data[i] == 0x55 and i + 4 < len(data):
            val = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"🔋 Датчик 4 (0x55): {val:.2f}")
            i += 5
            continue
        
        i += 1

def read_all_sensors():
    print("=== СЧИТЫВАЕМ ВСЕ ДАТЧИКИ ===\n")
    
    # Несколько запросов для уверенности
    for attempt in range(3):
        print(f"--- Запрос {attempt + 1} ---")
        resp = get_status()
        parse_sensors(resp)
        print()
        
        # Дополнительно показываем все float значения подряд
        print("Все возможные float значения в сырых байтах:")
        for j in range(0, len(resp) - 3):
            # Пробуем интерпретировать каждые 4 байта как float
            possible_float = struct.unpack('<f', resp[j:j+4])[0]
            # Фильтруем реалистичные значения
            if -40 < possible_float < 100 and abs(possible_float) < 1000:
                print(f"  Позиция {j}: {possible_float:.2f}")
        print("\n" + "="*50 + "\n")

if __name__ == "__main__":
    read_all_sensors()