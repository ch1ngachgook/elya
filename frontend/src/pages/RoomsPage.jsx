import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import RoomStatus from '../components/RoomStatus';
import { useAuthStore, useRoomStore } from '../store/useStore';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL || ''}/api`;

const RoomPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuthStore();
  const { rooms } = useRoomStore();
  
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  
  useEffect(() => {
    const loadRoom = async () => {
      if (!id) {
        setError('Идентификатор комнаты не указан');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        
        // Загружаем комнату
        const roomFromStore = rooms.find(r => r.id === id);
        if (roomFromStore) {
          setRoom(roomFromStore);
        } else {
          const response = await axios.get(`${API}/rooms/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setRoom(response.data);
        }
        
        setConnected(true);
        setLoading(false);
      } catch (err) {
        console.error('Error loading room:', err);
        setError('Не удалось загрузить информацию о комнате');
        setLoading(false);
      }
    };
    
    loadRoom();
  }, [id, token, rooms]);
  
  // ПРАВИЛЬНАЯ проверка доступа
  useEffect(() => {
    const checkAccess = async () => {
      try {
        // Администратор имеет доступ ко всем комнатам
        if (user && user.role === 'admin') {
          setHasAccess(true);
          return;
        }
        
        // Получаем бронирования пользователя
        const response = await axios.get(`${API}/bookings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const bookings = response.data;
        
        // Проверяем, есть ли бронирование для этой комнаты (активное или любое другое)
        // Главное - пользователь когда-то забронировал эту комнату
        const hasBooking = bookings.some(booking => booking.room_id === id);
        
        if (hasBooking) {
          setHasAccess(true);
        } else {
          setError('У вас нет доступа к этой комнате. Забронируйте её сначала.');
        }
      } catch (err) {
        console.error('Error checking access:', err);
      }
    };
    
    if (token && user && room) {
      checkAccess();
    } else if (token && user && !room) {
      // Ждем загрузки комнаты
    } else {
      setError('Пожалуйста, войдите в систему');
    }
  }, [id, token, user, room]);
  
  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        Загрузка...
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
        <div className="text-center mt-4">
          <button 
            onClick={() => navigate('/')} 
            className="btn btn-primary"
          >
            На главную
          </button>
        </div>
      </div>
    );
  }
  
  if (!hasAccess && user?.role !== 'admin') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-md mx-auto bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          ⚠️ У вас нет доступа к этой комнате. Комната доступна только после бронирования.
        </div>
        <div className="text-center mt-4">
          <button 
            onClick={() => navigate('/')} 
            className="btn btn-primary"
          >
            Забронировать комнату
          </button>
        </div>
      </div>
    );
  }
  
  if (!room) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        Комната не найдена
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">
          Комната {room.room_number}
        </h1>
        
        <div className="card mb-6">
          <RoomStatus roomId={id} isConnected={connected} />
        </div>
        
        <div className="flex justify-between">
          <button 
            onClick={() => navigate('/')} 
            className="btn btn-secondary"
          >
            На главную
          </button>
          <button 
            onClick={() => navigate('/bookings')} 
            className="btn btn-primary"
          >
            Мои бронирования
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoomPage;