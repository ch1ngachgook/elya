import socket

sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
sock.connect(("192.168.1.100", 7000))
print("Подключено, слушаем...")

sock.settimeout(5)
try:
    data = sock.recv(1024)
    print(f"Устройство прислало: {data.hex()}")
except socket.timeout:
    print("Устройство ничего не прислало (ждёт команду)")
sock.close()