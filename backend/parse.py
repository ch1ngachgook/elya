import socket

DEVICE_IP = "192.168.1.100"
DEVICE_PORT = 7000

# Отправляем команду на включение света
SET_LIGHT_ON = bytes([0x1A, 0x02, 0x08, 0x00])

sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
sock.connect((DEVICE_IP, DEVICE_PORT))
sock.send(SET_LIGHT_ON)

sock.settimeout(5)
response = sock.recv(1024)
print(f"Ответ: {response.hex()}")
print(f"Длина: {len(response)} байт")

# Парсим ответ
def parse_protobuf(data):
    i = 0
    result = {}
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 0:  # varint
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
        elif wire_type == 2:  # length-delimited
            length = 0
            shift = 0
            while i < len(data):
                b = data[i]
                i += 1
                length |= (b & 0x7F) << shift
                if (b & 0x80) == 0:
                    break
                shift += 7
            value = data[i:i+length]
            i += length
            result[tag] = value.hex()
        elif wire_type == 5:  # float
            import struct
            value = struct.unpack('<f', data[i:i+4])[0]
            i += 4
            result[tag] = value
    return result

parsed = parse_protobuf(response)
print(f"\nРасшифрованный ответ: {parsed}")

sock.close()