import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import RoomStatus from '../components/RoomStatus';
import { useAuthStore, useRoomStore } from '../store/useStore';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL || ''}/api`;

const RoomPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const { rooms } = useRoomStore();
  
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);
  
  useEffect(() => {
    const loadRoom = async () => {
      if (!id) {
        setError('Идентификатор комнаты не указан');
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        
        // Ищем комнату в хранилище или загружаем с сервера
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
  
  // ПРОВЕРКА ДОСТУПА УБРАНА - теперь любой залогиненный может зайти в любую комнату
  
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
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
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

        {room.photos && room.photos.length > 0 && (
  <div className="mb-6 space-y-3">
    {room.photos.map((url, i) => (
      <img
        key={i}
        src={url}
        alt={`Комната ${room.room_number}`}
        style={{ width: '100%', maxHeight: 320, objectFit: 'cover', borderRadius: 8 }}
      />
    ))}
  </div>
)}
<p className="mb-2">{room.description}</p>
<p className="mb-6 font-semibold">{room.price_per_night} ₽ за ночь</p>
        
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
        </div>
      </div>
    </div>
  );
};

export default RoomPage;