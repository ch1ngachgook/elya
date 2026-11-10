import socket
import asyncio
from concurrent.futures import ThreadPoolExecutor

HOST = "192.168.1.100"  # Измените на IP вашего устройства
PORT = 7000

class DeviceController:
    def __init__(self):
        self.executor = ThreadPoolExecutor(max_workers=1)
    
    def _send_command_sync(self, data):
        """Синхронная отправка команды (для использования в thread pool)"""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(3)
            sock.connect((HOST, PORT))
            sock.sendall(data)
            
            # Пытаемся получить ответ
            try:
                resp = sock.recv(1024)
                sock.close()
                return True, resp
            except socket.timeout:
                sock.close()
                return True, None
        except Exception as e:
            return False, str(e)
    
    async def send_command(self, data):
        """Асинхронная обертка для отправки команд"""
        loop = asyncio.get_event_loop()
        success, result = await loop.run_in_executor(
            self.executor, 
            self._send_command_sync, 
            data
        )
        return success, result
    
    async def toggle_light(self, turn_on: bool):
        """Управление светом"""
        if turn_on:
            return await self.send_command(b'\x12\x02\x08\x00')
        else:
            return await self.send_command(b'\x12\x02\x08\x01')
    
    async def toggle_door(self, unlock: bool):
        """Управление замком"""
        if unlock:
            return await self.send_command(b'\x12\x02\x08\x02')
        else:
            return await self.send_command(b'\x12\x02\x08\x03')
    
    async def get_status(self):
        """Получить статус устройства"""
        return await self.send_command(b'\x1a\x00')