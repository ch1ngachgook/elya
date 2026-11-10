// Сервис для взаимодействия с контроллером отеля через REST API (бэкенд) и BLE
// Поддерживает две стратегии:
// 1. REST API через HTTP (основной, для управления из браузера)
// 2. Прямое BLE-соединение через Web Bluetooth API (резервный)

// Константы для подключения
const BLE_SERVICE_UUID = '0000ff00-0000-1000-8000-00805f9b34fb';
const BLE_CHARACTERISTIC_UUID = '0000ff02-0000-1000-8000-00805f9b34fb';

// API URL (берём из переменной окружения или используем localhost)
const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

// Состояния для SetState
export const States = {
  LightOn: 0,
  LightOff: 1,
  DoorLockOpen: 2,
  DoorLockClose: 3,
  Channel1On: 4,
  Channel1Off: 5,
  Channel2On: 6,
  Channel2Off: 7
};

// Состояния устройств (для удобства в UI)
export const DeviceStates = {
  LIGHT_ON: 'LightOn',
  LIGHT_OFF: 'LightOff',
  DOOR_LOCK_OPEN: 'DoorLockOpen',
  DOOR_LOCK_CLOSE: 'DoorLockClose',
  CHANNEL1_ON: 'Channel1On',
  CHANNEL1_OFF: 'Channel1Off',
  CHANNEL2_ON: 'Channel2On',
  CHANNEL2_OFF: 'Channel2Off'
};

class ControllerAPI {
  constructor() {
    this.connected = false;
    this.connectionType = null; // 'rest' или 'ble'
    this.controllerInfo = null;
    this.currentState = null;
    this.onStateUpdate = null;
    this.onInfoUpdate = null;
    this.bleDevice = null;
    this.bleCharacteristic = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectTimeout = null;
    this.token = localStorage.getItem('token') || null;
    this.currentRoomId = null; // Теперь это номер комнаты (например "101")
  }

  // Установка токена авторизации
  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  // Установка ID текущей комнаты (по номеру комнаты, например "101")
  setRoomId(roomId) {
    this.currentRoomId = roomId;
    console.log(`Room ID set to: ${roomId}`);
  }

  // Выполнение HTTP запроса к бэкенду
  async apiRequest(endpoint, method = 'GET', body = null) {
    const url = `${API_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
    };
    
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const options = {
      method,
      headers,
    };
    
    if (body) {
      options.body = JSON.stringify(body);
    }
    
    try {
      console.log(`📤 API Request: ${method} ${url}`);
      const response = await fetch(url, options);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || `HTTP ${response.status}`);
      }
      
      if (response.status === 204) {
        return null;
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Инициализация соединения
  async init() {
    console.log('Using REST API for controller communication');
    this.connectionType = 'rest';
    this.connected = true;
    
    // Если есть ID комнаты, получаем её состояние
    if (this.currentRoomId) {
      await this.getRoomState();
    }
    
    return true;
  }

  // Получить информацию о контроллере (через бэкенд)
  async getInfo() {
    if (!this.currentRoomId) {
      console.warn('No room selected');
      return null;
    }
    
    try {
      const status = await this.apiRequest(`/api/room-status-by-number/${this.currentRoomId}`);
      return status;
    } catch (error) {
      console.error('Failed to get info:', error);
      return null;
    }
  }

  // Получить текущее состояние комнаты (устаревший метод, используйте getRoomState)
  async getState() {
    return this.getRoomState();
  }

  // Получить состояние комнаты по номеру комнаты (основной метод)
  async getRoomState(roomId = null) {
    const targetRoomId = roomId || this.currentRoomId;
    
    if (!targetRoomId) {
      console.warn('No room selected');
      return null;
    }
    
    try {
      // Используем новый эндпоинт по номеру комнаты
      const status = await this.apiRequest(`/api/room-status-by-number/${targetRoomId}`);
      
      const roomState = {
        room_id: targetRoomId,
        room_number: status.room_number || targetRoomId,
        light: status.light === 'on' ? 'on' : 'off',
        ac: status.ac === 'on' ? 'on' : 'off',
        door: status.door_locked ? 'locked' : 'unlocked',
        door_locked: status.door_locked,
        temperature: status.temperature || 22.5,
        humidity: status.humidity || 65,
        last_updated: status.last_updated || new Date().toISOString()
      };
      
      // Сохраняем текущее состояние
      this.currentState = roomState;
      
      // Вызываем колбэк если установлен
      if (this.onStateUpdate) {
        this.onStateUpdate({
          light_on: roomState.light === 'on',
          door_lock: roomState.door === 'locked',
          channel_1: false,
          channel_2: false,
          temperature: roomState.temperature,
          humidity: roomState.humidity,
          pressure: null
        });
      }
      
      return roomState;
    } catch (error) {
      console.error('Failed to get room state:', error);
      return null;
    }
  }

  // Получить состояние комнаты с устройств (реальные данные)
  async getRealRoomState(roomId = null) {
    const targetRoomId = roomId || this.currentRoomId;
    
    if (!targetRoomId) {
      console.warn('No room selected');
      return null;
    }
    
    try {
      if (this.connectionType === 'ble' && this.bleCharacteristic) {
        console.log('Getting state via BLE');
        // Здесь будет логика получения состояния через BLE
        return await this.getRoomState(targetRoomId);
      } else {
        return await this.getRoomState(targetRoomId);
      }
    } catch (error) {
      console.error('Failed to get real room state:', error);
      return null;
    }
  }

  // Установить состояние (общий метод)
  async setState(stateValue, roomId = null) {
    const targetRoomId = roomId || this.currentRoomId;
    
    if (!targetRoomId) {
      console.warn('No room selected');
      return false;
    }
    
    try {
      let result;
      
      // Маппинг состояний на эндпоинты бэкенда (используем новые эндпоинты по номеру комнаты)
      switch(stateValue) {
        case States.LightOn:
  console.log(`💡 Turning light ON in room ${targetRoomId}`);
  result = await this.apiRequest(`/api/room-status-by-number/${targetRoomId}/light`, 'PUT', { status: "on" });
  break;
  
case States.LightOff:
  console.log(`💡 Turning light OFF in room ${targetRoomId}`);
  result = await this.apiRequest(`/api/room-status-by-number/${targetRoomId}/light`, 'PUT', { status: "off" });
  break;
          
        case States.DoorLockOpen:
          console.log(`🚪 Unlocking door in room ${targetRoomId}`);
          result = await this.apiRequest(`/api/door-control-by-number/${targetRoomId}/unlock`, 'POST');
          break;
          
        case States.DoorLockClose:
          console.log(`🚪 Locking door in room ${targetRoomId}`);
          result = await this.apiRequest(`/api/door-control-by-number/${targetRoomId}/lock`, 'POST');
          break;
          
        case States.Channel1On:
          console.log(`📡 Channel 1 ON in room ${targetRoomId} (not implemented yet)`);
          return false;
          
        case States.Channel1Off:
          console.log(`📡 Channel 1 OFF in room ${targetRoomId} (not implemented yet)`);
          return false;
          
        case States.Channel2On:
          console.log(`📡 Channel 2 ON in room ${targetRoomId} (not implemented yet)`);
          return false;
          
        case States.Channel2Off:
          console.log(`📡 Channel 2 OFF in room ${targetRoomId} (not implemented yet)`);
          return false;
          
        default:
          console.log('Unknown state:', stateValue);
          return false;
      }
      
      // Обновляем состояние после изменения
      await this.getRoomState(targetRoomId);
      return true;
    } catch (error) {
      console.error('Failed to set state:', error);
      return false;
    }
  }

  // Включить свет
  async turnLightOn(roomId = null) {
    return this.setState(States.LightOn, roomId);
  }

  // Выключить свет
  async turnLightOff(roomId = null) {
    return this.setState(States.LightOff, roomId);
  }

  // Переключить свет (удобный метод)
  async toggleLight(roomId = null, turnOn = true) {
    if (turnOn) {
      return this.turnLightOn(roomId);
    } else {
      return this.turnLightOff(roomId);
    }
  }

  // Открыть дверь
  async unlockDoor(roomId = null) {
    return this.setState(States.DoorLockOpen, roomId);
  }

  // Закрыть дверь
  async lockDoor(roomId = null) {
    return this.setState(States.DoorLockClose, roomId);
  }

  // Переключить дверь (удобный метод)
  async toggleDoor(roomId = null, unlock = true) {
    if (unlock) {
      return this.unlockDoor(roomId);
    } else {
      return this.lockDoor(roomId);
    }
  }

  // Включить канал 1
  async channel1On(roomId = null) {
    return this.setState(States.Channel1On, roomId);
  }

  // Выключить канал 1
  async channel1Off(roomId = null) {
    return this.setState(States.Channel1Off, roomId);
  }

  // Включить канал 2
  async channel2On(roomId = null) {
    return this.setState(States.Channel2On, roomId);
  }

  // Выключить канал 2
  async channel2Off(roomId = null) {
    return this.setState(States.Channel2Off, roomId);
  }

  // Получить данные с датчиков (влажность, температура и т.д.)
  async getSensorData(roomId = null) {
    const targetRoomId = roomId || this.currentRoomId;
    
    if (!targetRoomId) {
      console.warn('No room selected');
      return null;
    }
    
    try {
      // Получаем статус комнаты, который содержит температуру и влажность
      const status = await this.getRoomState(targetRoomId);
      
      return {
        temperature: status?.temperature || 22.5,
        humidity: status?.humidity || 65,
        pressure: 1013,
        last_updated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Failed to get sensor data:', error);
      return null;
    }
  }

  // Установка обработчика обновления состояния
  setStateUpdateHandler(callback) {
    this.onStateUpdate = callback;
  }

  // Установка обработчика информации
  setInfoUpdateHandler(callback) {
    this.onInfoUpdate = callback;
  }

  // Подключение через BLE (резервный вариант)
  async connectBLE() {
    if (!navigator.bluetooth) {
      throw new Error('Web Bluetooth API not supported');
    }

    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [BLE_SERVICE_UUID] }],
        optionalServices: [BLE_SERVICE_UUID]
      });

      this.bleDevice = device;
      
      device.addEventListener('gattserverdisconnected', () => {
        console.log('BLE disconnected');
        this.connected = false;
        this.connectionType = 'rest';
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(BLE_SERVICE_UUID);
      this.bleCharacteristic = await service.getCharacteristic(BLE_CHARACTERISTIC_UUID);
      
      this.connected = true;
      this.connectionType = 'ble';
      
      await this.getRoomState();
      
      return true;
    } catch (error) {
      console.error('BLE connection failed:', error);
      throw error;
    }
  }

  // Переключение на BLE (если нужно)
  async switchToBLE() {
    try {
      await this.connectBLE();
      return true;
    } catch (error) {
      console.error('Failed to switch to BLE:', error);
      return false;
    }
  }

  // Попытка переподключения
  attemptReconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }
    
    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    
    console.log(`Reconnecting in ${delay}ms...`);
    
    this.reconnectTimeout = setTimeout(async () => {
      try {
        await this.init();
      } catch (error) {
        console.error('Reconnection failed:', error);
      }
    }, delay);
  }

  // Разрыв соединения
  disconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    
    if (this.bleDevice?.gatt?.connected) {
      this.bleDevice.gatt.disconnect();
    }
    
    this.connected = false;
    this.connectionType = null;
    this.reconnectAttempts = 0;
  }
}

const controllerAPI = new ControllerAPI();
export default controllerAPI;