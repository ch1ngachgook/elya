import React from 'react';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
} from 'chart.js';
import { Line, Pie } from 'react-chartjs-2';

// Регистрируем компоненты Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

// Компонент для отображения статистики отеля
const OccupancyChart = ({ occupancyData, rooms = [], bookings = [] }) => {
  
  // Если данных нет, показываем заглушку
  if (!occupancyData || occupancyData.length === 0) {
    return (
      <div className="bg-white rounded-xl p-8 text-center shadow-lg">
        <div className="text-4xl mb-4">📊</div>
        <h3 className="text-xl font-semibold text-gray-700 mb-2">Нет данных для отображения</h3>
        <p className="text-gray-500">Добавьте бронирования, чтобы увидеть статистику</p>
      </div>
    );
  }

  // Подсчет статистики
  const totalRooms = rooms.length || 20;
  const availableRooms = rooms.filter(r => r.status === 'available').length;
  const occupiedRooms = rooms.filter(r => r.status === 'occupied').length;
  const maintenanceRooms = rooms.filter(r => r.status === 'maintenance').length;
  const cleaningRooms = rooms.filter(r => r.status === 'cleaning').length;
  
  const occupancyPercent = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;
  
  // Получаем активные бронирования
  const activeBookings = bookings.filter(b => b.status === 'active' || b.status === 'pending');
  
  // Расчет выручки
  const totalRevenue = activeBookings.reduce((sum, b) => {
    if (!b.check_in_date || !b.check_out_date) return sum;
    
    const checkIn = new Date(b.check_in_date);
    const checkOut = new Date(b.check_out_date);
    const days = Math.max(1, Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24)));
    
    const room = rooms.find(r => r.id === b.room_id);
    const price = room?.price_per_night || 150;
    
    return sum + (days * price);
  }, 0);
  
  // Получаем данные для графика загрузки
  const validOccupancyData = occupancyData.filter(item => item.occupancy !== undefined);
  
  // График загрузки (линия)
  const lineChartData = {
    labels: validOccupancyData.map(item => {
      const date = new Date(item.date);
      return `${date.getDate()}/${date.getMonth() + 1}`;
    }),
    datasets: [
      {
        label: 'Загрузка отеля',
        data: validOccupancyData.map(item => item.occupancy),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      }
    ],
  };

  // Круговая диаграмма статусов комнат
  const statusPieData = {
    labels: ['Свободны', 'Заняты', 'Обслуживание', 'Уборка'],
    datasets: [
      {
        data: [availableRooms, occupiedRooms, maintenanceRooms, cleaningRooms],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(59, 130, 246, 0.8)',
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(239, 68, 68)',
          'rgb(245, 158, 11)',
          'rgb(59, 130, 246)',
        ],
        borderWidth: 2,
      },
    ],
  };

  // Настройки графиков
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { size: 14, weight: 'bold' },
          color: '#1f2937'
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `Загрузка: ${context.parsed.y}%`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: function(value) {
            return value + '%';
          },
          color: '#374151',
          font: { size: 12 }
        },
        title: {
          display: true,
          text: 'Загрузка (%)',
          font: { weight: 'bold', size: 14 },
          color: '#1f2937'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Дата',
          font: { weight: 'bold', size: 14 },
          color: '#1f2937'
        },
        ticks: {
          color: '#374151',
          font: { size: 11 }
        }
      }
    }
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          font: { size: 12, weight: 'bold' },
          color: '#1f2937',
          padding: 15
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            const label = context.label || '';
            const value = context.parsed || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percent = total > 0 ? Math.round((value / total) * 100) : 0;
            return `${label}: ${value} (${percent}%)`;
          }
        }
      }
    }
  };

  // Средняя цена номера
  const avgPrice = rooms.length > 0 
    ? Math.round(rooms.reduce((sum, r) => sum + (r.price_per_night || 0), 0) / rooms.length) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Карточки статистики */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Всего номеров</p>
              <p className="text-3xl font-bold">{totalRooms}</p>
            </div>
            <div className="text-3xl">🏨</div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Свободно</p>
              <p className="text-3xl font-bold">{availableRooms}</p>
            </div>
            <div className="text-3xl">✅</div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium">Занято</p>
              <p className="text-3xl font-bold">{occupiedRooms}</p>
            </div>
            <div className="text-3xl">🔒</div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Загрузка</p>
              <p className="text-3xl font-bold">{occupancyPercent}%</p>
            </div>
            <div className="text-3xl">📈</div>
          </div>
        </div>
      </div>
      
      {/* График загрузки по дням */}
      <div className="bg-white rounded-xl p-6 shadow-lg">
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
          <span className="text-blue-500 text-2xl">📊</span> 
          <span className="bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">Динамика загрузки отеля</span>
        </h3>
        <div className="h-80">
          <Line data={lineChartData} options={lineOptions} />
        </div>
      </div>
      
      {/* Графики в два столбца */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Круговая диаграмма статусов */}
        <div className="bg-white rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
            <span className="text-green-500 text-2xl">🥧</span>
            <span className="bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">Распределение номеров</span>
          </h3>
          <div className="h-64">
            <Pie data={statusPieData} options={pieOptions} />
          </div>
        </div>
        
        {/* Дополнительная статистика */}
        <div className="bg-white rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
            <span className="text-yellow-500 text-2xl">💰</span>
            <span className="bg-gradient-to-r from-yellow-600 to-yellow-800 bg-clip-text text-transparent">Финансовая статистика</span>
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <span className="text-gray-700 font-medium">Выручка за активные бронирования</span>
              <span className="text-2xl font-bold text-green-600">{totalRevenue.toLocaleString()} ₽</span>
            </div>
            <div className="flex justify-between items-center border-b pb-3">
              <span className="text-gray-700 font-medium">Средняя цена номера</span>
              <span className="text-xl font-semibold text-blue-600">{avgPrice.toLocaleString()} ₽</span>
            </div>
            <div className="flex justify-between items-center border-b pb-3">
              <span className="text-gray-700 font-medium">Активных бронирований</span>
              <span className="text-xl font-semibold text-purple-600">{activeBookings.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 font-medium">Прогнозируемый доход за месяц</span>
              <span className="text-xl font-semibold text-orange-600">
                {Math.round(totalRevenue * 1.2).toLocaleString()} ₽
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Дополнительная информация */}
      <div className="bg-gradient-to-r from-gray-100 to-gray-200 rounded-xl p-4 text-center shadow-inner">
        <p className="text-gray-700 text-sm font-medium">
          📈 Данные обновляются в реальном времени | Активных броней: {activeBookings.length} | Общая выручка: {totalRevenue.toLocaleString()} ₽
        </p>
      </div>
    </div>
  );
};

export default OccupancyChart;