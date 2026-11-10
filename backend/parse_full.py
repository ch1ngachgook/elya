import socket
import struct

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

# Полный парсер Protobuf для StateResponse
def parse_state_response(data):
    i = 0
    result = {}
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 0:  # varint (enum, bool)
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
            # Это вложенное сообщение StateResponse
            if tag == 2:  # поле state
                nested = parse_state_response(data[i:i+length])
                result.update(nested)
            else:
                value = data[i:i+length]
                result[tag] = value.hex()
            i += length
        elif wire_type == 5:  # float (32-bit)
            value = struct.unpack('<f', data[i:i+4])[0]
            i += 4
            result[tag] = value
    
    return result

# Парсим весь ответ
def parse_response(data):
    i = 0
    result = {}
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 2:  # length-delimited (вложенное сообщение)
            length = 0
            shift = 0
            while i < len(data):
                b = data[i]
                i += 1
                length |= (b & 0x7F) << shift
                if (b & 0x80) == 0:
                    break
                shift += 7
            
            if tag == 2:  # поле state (StateResponse)
                result['state'] = parse_state_response(data[i:i+length])
            elif tag == 1:  # поле info (InfoResponse)
                result['info'] = parse_info_response(data[i:i+length])
            i += length
    
    return result

def parse_info_response(data):
    i = 0
    result = {}
    while i < len(data):
        tag = data[i] >> 3
        wire_type = data[i] & 0x07
        i += 1
        
        if wire_type == 2:  # string
            length = 0
            shift = 0
            while i < len(data):
                b = data[i]
                i += 1
                length |= (b & 0x7F) << shift
                if (b & 0x80) == 0:
                    break
                shift += 7
            value = data[i:i+length].decode('utf-8')
            i += length
            
            field_names = {1: 'ip', 2: 'mac', 3: 'ble_name', 4: 'token'}
            result[field_names.get(tag, tag)] = value
    
    return result

# Расшифровываем
parsed = parse_response(response)
print("\n=== РАСШИФРОВАННЫЙ ОТВЕТ ===")

if 'state' in parsed:
    state = parsed['state']
    print("\n📊 Состояние устройства:")
    
    light_states = {0: "OFF", 1: "ON"}
    lock_states = {0: "Closed", 1: "Open"}
    channel_states = {0: "OFF", 1: "ON"}
    
    print(f"  💡 Свет: {light_states.get(state.get(1), '?')}")
    print(f"  🔒 Дверь: {lock_states.get(state.get(2), '?')}")
    print(f"  📡 Канал 1: {channel_states.get(state.get(3), '?')}")
    print(f"  📡 Канал 2: {channel_states.get(state.get(4), '?')}")
    print(f"  🌡️ Температура: {state.get(5, '?')} °C")
    print(f"  💨 Давление: {state.get(6, '?')} hPa")
    print(f"  💧 Влажность: {state.get(7, '?')} %")

sock.close()