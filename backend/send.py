import socket

DEVICE_IP = "192.168.1.100"
DEVICE_PORT = 7000

# SetState: поле 3, внутри поле 1 (state) со значением 0 (LightOn)
# 0x1A = (3 << 3) | 2 (length-delimited)
# 0x02 = длина 2 байта
# 0x08 = (1 << 3) | 0 (поле 1, varint)
# 0x00 = LightOn (0)
SET_LIGHT_ON = bytes([0x1A, 0x02, 0x08, 0x00])

print(f"Отправляем SetLightOn: {SET_LIGHT_ON.hex()}")

sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
sock.connect((DEVICE_IP, DEVICE_PORT))
sock.send(SET_LIGHT_ON)

sock.settimeout(5)
try:
    response = sock.recv(1024)
    print(f"Ответ: {response.hex()}")
except socket.timeout:
    print("Таймаут")
sock.close()