import socket
import time

HOST = "192.168.1.100"
PORT = 7000

def send_command(data, desc):
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(3)
        sock.connect((HOST, PORT))
        
        print(f"→ {desc}: {data.hex()}")
        sock.sendall(data)
        
        try:
            resp = sock.recv(1024)
            if resp:
                if resp == b'\x18\x00':
                    print(f"← ✅ Подтверждение (OK)")
                else:
                    print(f"← 📊 Данные: {resp.hex()} ({len(resp)} байт)")
                    
                    # Если получили статус (команда 9) — расшифровываем
                    if data == b'\x1a\x00' and len(resp) > 5:
                        print("   Расшифровка статуса:")
                        # Первые байты обычно содержат состояние
                        if resp[3] == 0x01:
                            print("      💡 Свет: ВКЛ")
                        elif resp[3] == 0x00:
                            print("      💡 Свет: ВЫКЛ")
                        # Дальше можно добавить расшифровку замка и каналов
            else:
                print("⚠️ Пустой ответ")
        except socket.timeout:
            print("⏳ Таймаут (но команда отправлена)")
        
        sock.close()
    except Exception as e:
        print(f"❌ Ошибка: {e}")

def menu():
    while True:
        print("\n" + "="*40)
        print("     УПРАВЛЕНИЕ КОНТРОЛЛЕРОМ")
        print("="*40)
        print("1 - 💡 Включить свет")
        print("2 - 🌑 Выключить свет")
        print("3 - 🚪 Открыть замок")
        print("4 - 🔒 Закрыть замок")
        print("5 - 🔌 Включить канал 1")
        print("6 - ⚡ Выключить канал 1")
        print("7 - 🔊 Включить канал 2")
        print("8 - 🔇 Выключить канал 2")
        print("9 - 📊 Получить статус")
        print("0 - ❌ Выход")
        print("-"*40)
        
        choice = input("Выбери действие: ").strip()
        
        if choice == "1":
            send_command(b'\x12\x02\x08\x00', "Включить свет")
        elif choice == "2":
            send_command(b'\x12\x02\x08\x01', "Выключить свет")
        elif choice == "3":
            send_command(b'\x12\x02\x08\x02', "Открыть замок")
        elif choice == "4":
            send_command(b'\x12\x02\x08\x03', "Закрыть замок")
        elif choice == "5":
            send_command(b'\x12\x02\x08\x04', "Включить канал 1")  # предположительно
        elif choice == "6":
            send_command(b'\x12\x02\x08\x05', "Выключить канал 1") # предположительно
        elif choice == "7":
            send_command(b'\x12\x02\x08\x06', "Включить канал 2")  # предположительно
        elif choice == "8":
            send_command(b'\x12\x02\x08\x07', "Выключить канал 2") # предположительно
        elif choice == "9":
            send_command(b'\x1a\x00', "Получить статус")
        elif choice == "0":
            print("\n👋 До свидания!")
            break
        else:
            print("❌ Неверный ввод. Попробуй снова.")

if __name__ == "__main__":
    print("\n🔌 Подключаюсь к контроллеру...")
    # Тестовое подключение
    try:
        test_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        test_sock.settimeout(2)
        test_sock.connect((HOST, PORT))
        test_sock.close()
        print(f"✅ Устройство найдено на {HOST}:{PORT}\n")
    except:
        print(f"⚠️ Не удалось подключиться к {HOST}:{PORT}")
        print("Проверь, включено ли устройство и правильный ли IP\n")
    
    menu()