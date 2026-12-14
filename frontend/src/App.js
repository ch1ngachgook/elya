import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, Link } from "react-router-dom";
import "./App.css";

// Импортируем наши хранилища
import { useAuthStore, useRoomStore } from "./store/useStore";

// Импортируем страницы и компоненты
import RoomPage from "./pages/RoomPage";
import AdminPage from "./pages/AdminPage";
import RoomControlPage from "./pages/RoomControlPage";
import BookingModal from "./components/BookingModal";

// Компонент аутентификации
const PrivateRoute = ({ children, requiredRole = null }) => {
  const { token, user } = useAuthStore();
  
  if (!token) {
    return <Navigate to="/login" />;
  }
  
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" />;
  }
  
  return children;
};

// Компонент заголовка
const Header = () => {
  const { token, user, logout } = useAuthStore();
  const navigate = useNavigate();
  
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  
  return (
    <header className="eleon-gradient text-white shadow-lg">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
          </svg>
          <span className="text-2xl font-bold tracking-wider">ELEON</span>
        </Link>
        
        <nav className="flex items-center space-x-6">
          <Link to="/" className="hover:text-[#1abc9c] transition duration-200 font-medium">Главная</Link>
          {token ? (
            <>
              <Link to="/profile" className="hover:text-[#1abc9c] transition duration-200 font-medium">👤 Профиль</Link>
              <Link to="/bookings" className="hover:text-[#1abc9c] transition duration-200 font-medium">Мои бронирования</Link>
              {user?.role === 'admin' && (
                <Link to="/admin" className="hover:text-[#1abc9c] transition duration-200 font-medium">Управление</Link>
              )}
              <div className="flex items-center space-x-2">
                <span className="text-sm opacity-80">
                  {user?.full_name}
                </span>
                <button 
                  onClick={handleLogout} 
                  className="bg-[#e74c3c] hover:bg-[#c0392b] text-white py-1 px-3 rounded-full text-sm transition duration-200"
                >
                  Выход
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:text-[#1abc9c] transition duration-200 font-medium">Вход</Link>
              <Link 
                to="/register" 
                className="bg-[#1abc9c] hover:bg-[#16a085] text-white py-1 px-3 rounded-full text-sm transition duration-200"
              >
                Регистрация
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

// Страница входа
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading, error } = useAuthStore();
  const navigate = useNavigate();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password);
    if (success) {
      navigate('/');
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-[#2c3e50] to-[#3498db]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white">Вход в аккаунт</h2>
      </div>
      
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input
                id="email"
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div>
              <label htmlFor="password" className="label">Пароль</label>
              <input
                id="password"
                type="password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            
            <div>
              <button
                type="submit"
                className="w-full btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Вход...' : 'Войти'}
              </button>
            </div>
          </form>
          
          <div className="mt-6">
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Нет аккаунта?{' '}
                <Link to="/register" className="font-medium text-blue-600 hover:text-blue-500">
                  Зарегистрироваться
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Страница регистрации
const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const { register, loading, error } = useAuthStore();
  const navigate = useNavigate();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await register(email, password, fullName);
    if (success) {
      navigate('/');
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-[#2c3e50] to-[#3498db]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white">Создание аккаунта</h2>
      </div>
      
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="fullName" className="label">Полное имя</label>
              <input
                id="fullName"
                type="text"
                required
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input
                id="email"
                type="email"
                required
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div>
              <label htmlFor="password" className="label">Пароль</label>
              <input
                id="password"
                type="password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            
            <div>
              <button
                type="submit"
                className="w-full btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Регистрация...' : 'Зарегистрироваться'}
              </button>
            </div>
          </form>
          
          <div className="mt-6">
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Уже есть аккаунт?{' '}
                <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
                  Войти
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Страница профиля пользователя
const ProfilePage = () => {
  const { token, user, updateUser, loading: authLoading } = useAuthStore();
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    passport: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  
  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        phone: user.phone || '',
        passport: user.passport || '',
      });
    }
  }, [user]);
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    
    try {
      const response = await fetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        const updatedUser = await response.json();
        // Обновляем пользователя в хранилище
        useAuthStore.getState().setUser(updatedUser);
        setMessage({ type: 'success', text: 'Профиль успешно обновлён!' });
      } else {
        setMessage({ type: 'error', text: 'Ошибка при обновлении профиля' });
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage({ type: 'error', text: 'Ошибка сети' });
    } finally {
      setLoading(false);
    }
  };
  
  if (!user) {
    return <div className="container mx-auto px-4 py-8 text-center">Загрузка...</div>;
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Мой профиль</h1>
        
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="label">Полное имя</label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="input"
                  required
                />
              </div>
              
              <div>
  <label className="label">Email</label>
  <input
    type="email"
    value={user.email}
    disabled
    className="input"
  />
  <p className="text-xs text-gray-500 mt-1">Email невозможно изменить</p>
</div>
              
              <div>
                <label className="label">Телефон</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+7 (999) 123-45-67"
                  className="input"
                />
              </div>
              
              <div>
                <label className="label">Паспортные данные</label>
                <textarea
                  name="passport"
                  value={formData.passport}
                  onChange={handleChange}
                  placeholder="Серия, номер, кем выдан..."
                  className="input"
                  rows="3"
                />
              </div>
              
              {message && (
                <div className={`p-3 rounded ${
                  message.type === 'success' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {message.text}
                </div>
              )}
              
              <button 
                type="submit" 
                className="btn-primary w-full"
                disabled={loading}
              >
                {loading ? 'Сохранение...' : 'Сохранить изменения'}
              </button>
            </div>
          </form>
          
          <div className="mt-6 pt-6 border-t">
            <h3 className="font-semibold mb-2">Информация об аккаунте</h3>
            <p className="text-sm text-gray-600">
              Роль: {user.role === 'admin' ? 'Администратор' : 'Гость'}
            </p>
            <p className="text-sm text-gray-600">
              ID: {user.id}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Главная страница (список комнат с бронированием)
const Home = () => {
  const { rooms, loading, error, fetchRooms, userBookings, fetchUserBookings } = useRoomStore();
  const { token } = useAuthStore();
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();
  
  useEffect(() => {
    fetchRooms();
    if (token) {
      fetchUserBookings();
    }
  }, [fetchRooms, fetchUserBookings, token]);
  
  const handleBookClick = (room) => {
    if (room.status !== 'available') {
      alert('Эта комната недоступна для бронирования');
      return;
    }
    setSelectedRoom(room);
    setModalOpen(true);
  };
  
  const handleBookingSuccess = (roomId) => {
    fetchRooms();
    fetchUserBookings();
    navigate(`/room/${roomId}`);
  };
  
 const isBookedByUser = (roomId) => {
  return userBookings.some(
    booking => booking.room_id === roomId && booking.status === 'active'
  );
};
  
  if (loading) {
    return <div className="container mx-auto px-4 py-8 text-center">Загрузка списка номеров...</div>;
  }
  
  if (error) {
    return <div className="container mx-auto px-4 py-8 text-center text-red-600">{error}</div>;
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Доступные номера</h1>
      
      {!token ? (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6">
          <p>Пожалуйста, <Link to="/login" className="underline">войдите</Link> или <Link to="/register" className="underline">зарегистрируйтесь</Link> для бронирования номера.</p>
        </div>
      ) : null}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room) => {
          const bookedByUser = isBookedByUser(room.id);
          
          return (
           <div key={room.id} className="card hover:shadow-lg transition-shadow">
              {room.photos && room.photos.length > 0 && (
                <img
                  src={room.photos[0]}
                  alt={`Номер ${room.room_number}`}
                  style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }}
                />
              )}
              <h3 className="text-xl font-semibold mb-2">Номер {room.room_number}</h3>
              <p className="text-gray-600 mb-1">Этаж: {room.floor}</p>
              <p className="text-gray-600 mb-1">Цена: {room.price_per_night}₽/ночь</p>
              <p className="text-gray-600 mb-4">{room.description}</p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                {room.features.map((feature, index) => (
                  <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                    {feature}
                  </span>
                ))}
              </div>
              
              <div className="flex justify-between items-center">
                <span className={`px-2 py-1 rounded text-sm ${
                  room.status === 'available' ? 'bg-green-100 text-green-800' :
                  room.status === 'occupied' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {room.status === 'available' ? 'Свободен' : 
                   room.status === 'occupied' ? 'Занят' : 
                   room.status === 'maintenance' ? 'На обслуживании' : 
                   room.status === 'cleaning' ? 'На уборке' : 'Неизвестно'}
                </span>
                
                {bookedByUser ? (
                  <button 
                    onClick={() => navigate(`/room/${room.id}`)}
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                  >
                    Управлять номером
                  </button>
                ) : (
                  <button 
                    onClick={() => handleBookClick(room)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    disabled={room.status !== 'available' || !token}
                  >
                    {room.status === 'available' ? 'Забронировать' : 'Недоступен'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {rooms.length === 0 && (
        <div className="text-center text-gray-500 py-8">На данный момент нет доступных номеров.</div>
      )}
      
      {selectedRoom && (
        <BookingModal
          room={selectedRoom}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          onSuccess={() => handleBookingSuccess(selectedRoom.id)}
        />
      )}
    </div>
  );
};

// Страница "Мои бронирования"
const MyBookings = () => {
  const { userBookings, loading, error, fetchUserBookings, cancelBooking } = useRoomStore();
  const { token } = useAuthStore();
  const [roomData, setRoomData] = useState({});
  const [cancelingId, setCancelingId] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const navigate = useNavigate();
  
  useEffect(() => {
    if (token) {
      fetchUserBookings();
    }
  }, [token, fetchUserBookings]);
  
  // Загрузка информации о комнатах
  useEffect(() => {
    const fetchRoomDetails = async () => {
      const rooms = { ...roomData };
      let updated = false;
      
      for (const booking of userBookings) {
        if (!rooms[booking.room_id]) {
          try {
            const response = await fetch(`/api/rooms/${booking.room_id}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const room = await response.json();
            if (room) {
              rooms[booking.room_id] = room;
              updated = true;
            }
          } catch (error) {
            console.error(`Ошибка получения данных о комнате ${booking.room_id}:`, error);
          }
        }
      }
      
      if (updated) {
        setRoomData(rooms);
      }
    };
    
    if (userBookings.length > 0) {
      fetchRoomDetails();
    }
  }, [userBookings, token]);
  
  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Вы уверены, что хотите отменить бронирование? Комната станет доступной для других.')) {
      setCancelingId(bookingId);
      try {
        await cancelBooking(bookingId);
        alert('Бронирование успешно отменено');
        await fetchUserBookings();
      } catch (error) {
        console.error('Ошибка отмены бронирования:', error);
        alert('Ошибка при отмене бронирования');
      } finally {
        setCancelingId(null);
      }
    }
  };
  
  const handleUnbookRoom = async (bookingId) => {
    if (window.confirm('Разбронировать комнату? Она станет доступной для других пользователей.')) {
      setProcessingId(bookingId);
      try {
        await cancelBooking(bookingId);
        alert('Комната успешно разбронирована');
        await fetchUserBookings();
      } catch (error) {
        console.error('Ошибка разбронирования:', error);
        alert('Ошибка при разбронировании');
      } finally {
        setProcessingId(null);
      }
    }
  };
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  };
  
  if (loading) {
    return <div className="container mx-auto px-4 py-8 text-center">Загрузка бронирований...</div>;
  }
  
  if (error) {
    return <div className="container mx-auto px-4 py-8 text-center text-red-600">{error}</div>;
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Мои бронирования</h1>
      
      {userBookings.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">У вас еще нет бронирований.</p>
          <Link to="/" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Забронировать номер
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {userBookings.map((booking) => {
            const room = roomData[booking.room_id];
            const isActive = booking.status === 'active';
            const isPast = new Date(booking.check_out_date) < new Date();
            
            return (
              <div key={booking.id} className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start flex-wrap gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">
                      {room ? `Номер ${room.room_number}` : `Комната ${booking.room_id}`}
                    </h3>
                    {room && (
                      <>
                        <p className="text-gray-600 mb-1">Этаж: {room.floor}</p>
                        <p className="text-gray-600 mb-1">Цена: {room.price_per_night}₽/ночь</p>
                      </>
                    )}
                    <p className="text-gray-600 mb-1">
                      📅 {formatDate(booking.check_in_date)} — {formatDate(booking.check_out_date)}
                    </p>
                    <p className="text-gray-600 mb-2">
                      Статус: <span className={`font-medium ${
                        booking.status === 'active' ? 'text-green-600' :
                        booking.status === 'cancelled' ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {booking.status === 'active' ? 'Активно' :
                         booking.status === 'cancelled' ? 'Отменено' :
                         booking.status === 'completed' ? 'Завершено' : 'Неизвестно'}
                      </span>
                    </p>
                    {room && room.features && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {room.features.slice(0, 3).map((feature, idx) => (
                          <span key={idx} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                            {feature}
                          </span>
                        ))}
                        {room.features.length > 3 && (
                          <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded">
                            +{room.features.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col space-y-2 min-w-[160px]">
                    {isActive && !isPast && (
                      <>
                        <Link
                          to={`/room/${booking.room_id}`}
                          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-center"
                        >
                          🚪 Управление номером
                        </Link>
                        
                        <button
                          onClick={() => handleUnbookRoom(booking.id)}
                          disabled={processingId === booking.id}
                          className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600 disabled:bg-gray-400 text-center"
                        >
                          {processingId === booking.id ? '⏳ Разбронирование...' : '🔓 Разбронировать'}
                        </button>
                        
                        <button
                          onClick={() => handleCancelBooking(booking.id)}
                          disabled={cancelingId === booking.id}
                          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-400 text-center"
                        >
                          {cancelingId === booking.id ? '⏳ Отмена...' : '❌ Отменить бронь'}
                        </button>
                      </>
                    )}
                    {!isActive && (
                      <span className="text-gray-400 text-sm text-center">Бронирование неактивно</span>
                    )}
                    {isPast && (
                      <span className="text-gray-400 text-sm text-center">Даты прошли</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Header />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<PrivateRoute><ProfilePage /></PrivateRoute>} />
          <Route path="/room/:id" element={<PrivateRoute><RoomPage /></PrivateRoute>} />
          <Route path="/room-control/:id" element={<PrivateRoute requiredRole="admin"><RoomControlPage /></PrivateRoute>} />
          <Route path="/bookings" element={<PrivateRoute><MyBookings /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute requiredRole="admin"><AdminPage /></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;