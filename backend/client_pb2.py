# client_final_working.py
import socket
import struct
import time

HOST = "192.168.1.100"
PORT = 7000

def send_command(cmd_data, desc):
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(3)
        sock.connect((HOST, PORT))
        
        print(f"→ {desc}: {cmd_data.hex()}")
        sock.sendall(cmd_data)
        
        try:
            resp = sock.recv(1024)
            if resp:
                if len(resp) > 10:
                    # Это полный статус — расшифровываем
                    decode_status(resp)
                elif resp == b'\x18\x00':
                    print("← ✅ OK")
                else:
                    print(f"← Ответ: {resp.hex()}")
            else:
                print("⚠️ Пустой ответ (команда принята)")
        except socket.timeout:
            print("⏳ Таймаут (команда отправлена)")
        
        sock.close()
    except Exception as e:
        print(f"❌ Ошибка: {e}")

def decode_status(data):
    """Расшифровка DeviceState из protobuf"""
    print("\n← 📊 СОСТОЯНИЕ УСТРОЙСТВА:")
    
    i = 0
    while i < len(data):
        if data[i] == 0x08:  # light (field 1)
            value = data[i+1]
            print(f"   💡 Свет:      {'🟢 ВКЛ' if value else '⚫ ВЫКЛ'}")
            i += 2
        elif data[i] == 0x10:  # door_open (field 2)
            value = data[i+1]
            print(f"   🚪 Замок:     {'🔓 ОТКРЫТ' if value else '🔒 ЗАКРЫТ'}")
            i += 2
        elif data[i] == 0x18:  # channel1 (field 3)
            value = data[i+1]
            print(f"   🔌 Канал 1:   {'🟢 ВКЛ' if value else '⚫ ВЫКЛ'}")
            i += 2
        elif data[i] == 0x20:  # channel2 (field 4)
            value = data[i+1]
            print(f"   🔊 Канал 2:   {'🟢 ВКЛ' if value else '⚫ ВЫКЛ'}")
            i += 2
        elif data[i] == 0x2d:  # temperature (field 5, float)
            temp = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"   🌡️ Температура: {temp:.1f}°C")
            i += 5
        elif data[i] == 0x35:  # pressure (field 6, float)
            pressure = struct.unpack('<f', data[i+1:i+5])[0]
            if pressure > 80000:
                print(f"   📊 Давление:    {pressure/100:.1f} гПа")
            else:
                print(f"   📊 Давление:    {pressure:.2f}")
            i += 5
        elif data[i] == 0x3d:  # humidity (field 7, float)
            humidity = struct.unpack('<f', data[i+1:i+5])[0]
            print(f"   💧 Влажность:   {humidity:.1f}%")
            i += 5
        else:
            i += 1
    print()

def menu():
    while True:
        print("\n" + "="*55)
        print("        УПРАВЛЕНИЕ КОНТРОЛЛЕРОМ")
        print("="*55)
        print("1  - 💡 Включить свет")
        print("2  - 🌑 Выключить свет")
        print("3  - 🚪 Открыть замок")
        print("4  - 🔒 Закрыть замок")
        print("5  - 🔌 Включить канал 1")
        print("6  - ⚡ Выключить канал 1")
        print("7  - 🔊 Включить канал 2")
        print("8  - 🔇 Выключить канал 2")
        print("9  - 📊 Получить состояние")
        print("0  - ❌ Выход")
        print("-"*55)
        
        choice = input("Выбери действие: ").strip()
        
        # Рабочие команды из ваших тестов
        if choice == '1':
            send_command(b'\x12\x02\x08\x00', "Включить свет")
        elif choice == '2':
            send_command(b'\x12\x02\x08\x01', "Выключить свет")
        elif choice == '3':
            send_command(b'\x12\x02\x08\x02', "Открыть замок")
        elif choice == '4':
            send_command(b'\x12\x02\x08\x03', "Закрыть замок")
        elif choice == '5':
            send_command(b'\x12\x02\x08\x04', "Включить канал 1")
        elif choice == '6':
            send_command(b'\x12\x02\x08\x05', "Выключить канал 1")
        elif choice == '7':
            send_command(b'\x12\x02\x08\x06', "Включить канал 2")
        elif choice == '8':
            send_command(b'\x12\x02\x08\x07', "Выключить канал 2")
        elif choice == '9':
            send_command(b'\x1a\x00', "Получить состояние")
        elif choice == '0':
            print("\n👋 До свидания!")
            break
        else:
            print("❌ Неверный ввод")

if __name__ == "__main__":
    print("\n🔌 Подключение к контроллеру...")
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(2)
        sock.connect((HOST, PORT))
        sock.close()
        print(f"✅ Устройство найдено на {HOST}:{PORT}")
    except:
        print(f"⚠️ Не могу подключиться к {HOST}:{PORT}")
        print("Проверь подключение и IP")
    
    menu()