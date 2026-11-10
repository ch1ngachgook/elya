import React, { useState } from 'react';
import { useRoomStore } from '../store/useStore';

const BookingModal = ({ room, isOpen, onClose, onSuccess }) => {
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { bookRoom } = useRoomStore();
  
  if (!isOpen) return null;
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const success = await bookRoom(room.id, checkInDate, checkOutDate);
      if (success) {
        onSuccess && onSuccess();
        onClose();
      } else {
        setError('Не удалось забронировать комнату');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-xl font-bold mb-4">Бронирование комнаты {room.room_number}</h2>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Дата заезда</label>
            <input
              type="date"
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
              required
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Дата выезда</label>
            <input
              type="date"
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
              required
              min={checkInDate || new Date().toISOString().split('T')[0]}
            />
          </div>
          
          {error && (
            <div className="mb-4 text-red-600 text-sm">{error}</div>
          )}
          
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Бронирование...' : 'Забронировать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;