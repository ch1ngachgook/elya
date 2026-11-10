import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, useRoomStore } from '../store/useStore';

const MyBookings = () => {
  const navigate = useNavigate();
  const { token, user } = useAuthStore();
  const { userBookings, fetchUserBookings, cancelBooking } = useRoomStore();
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    if (token) {
      fetchUserBookings();
    }
  }, [token]);
  
  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Вы уверены, что хотите отменить бронирование?')) {
      setLoading(true);
      const success = await cancelBooking(bookingId);
      if (success) {
        alert('Бронирование отменено');
      }
      setLoading(false);
    }
  };
  
  const handleManageRoom = (roomId) => {
    navigate(`/room/${roomId}`);
  };
  
  if (!userBookings.length && !loading) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-3xl font-bold mb-6">Мои бронирования</h1>
        <p className="text-gray-600">У вас пока нет бронирований</p>
        <button
          onClick={() => navigate('/rooms')}
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Забронировать номер
        </button>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Мои бронирования</h1>
      
      <div className="space-y-4">
        {userBookings.map(booking => {
          const isActive = booking.status === 'active';
          const checkIn = new Date(booking.check_in_date).toLocaleDateString();
          const checkOut = new Date(booking.check_out_date).toLocaleDateString();
          
          return (
            <div key={booking.id} className="border rounded-lg p-4 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-semibold">Номер {booking.room_id}</h3>
                  <p className="text-gray-600 mt-1">
                    Заезд: {checkIn} | Выезд: {checkOut}
                  </p>
                  <p className="text-gray-600">
                    Статус: <span className={booking.status === 'active' ? 'text-green-600' : 'text-red-600'}>
                      {booking.status === 'active' ? 'Активно' : 'Отменено'}
                    </span>
                  </p>
                </div>
                
                <div className="flex gap-2">
                  {isActive && (
                    <>
                      <button
                        onClick={() => handleManageRoom(booking.room_id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        Управление
                      </button>
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={loading}
                        className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        Отменить
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyBookings;