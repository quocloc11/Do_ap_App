// src/context/mockData.js
// =====================================================================
// MOCK DATA - Giả lập dữ liệu lấy từ Cloud Server (Database)
// Trong đồ án thực tế, các dữ liệu này sẽ được lấy qua API (MQTT/HTTP)
// từ ESP32 trạm sạc gửi lên Cloud, và Cloud trả về cho App.
// Toàn bộ file này là JS thuần (ES6 truyền thống), không dùng cú pháp
// đặc thù trình duyệt (window/document) và không dùng private field (#).
// =====================================================================

export var MOCK_STATIONS = [
  {
    id: 'ST001',
    name: 'Tram sac Khoa CN Dien Tu - IUH',
    address: '12 Nguyen Van Bao, Go Vap, TP.HCM',
    latitude: 10.8231,
    longitude: 106.6297,
    totalSlots: 6,
    availableSlots: 3,
    pricePerKwh: 3500,
    status: 'active',
    connectorType: 'Type 2 / RFID',
    maxPowerKw: 7.4,
    rating: 4.6,
  },
  {
    id: 'ST002',
    name: 'Tram sac Vincom Go Vap',
    address: '12 Phan Van Tri, Go Vap, TP.HCM',
    latitude: 10.8329,
    longitude: 106.6822,
    totalSlots: 10,
    availableSlots: 0,
    pricePerKwh: 3800,
    status: 'active',
    connectorType: 'Type 2 / RFID',
    maxPowerKw: 11,
    rating: 4.3,
  },
  {
    id: 'ST003',
    name: 'Tram sac chung cu Sunrise City',
    address: '23 Nguyen Huu Tho, Q.7, TP.HCM',
    latitude: 10.7374,
    longitude: 106.7032,
    totalSlots: 4,
    availableSlots: 2,
    pricePerKwh: 3600,
    status: 'maintenance',
    connectorType: 'Type 2 / RFID',
    maxPowerKw: 7.4,
    rating: 4.1,
  },
  {
    id: 'ST004',
    name: 'Tram sac bai xe Landmark 81',
    address: '720A Dien Bien Phu, Binh Thanh, TP.HCM',
    latitude: 10.7951,
    longitude: 106.7218,
    totalSlots: 8,
    availableSlots: 5,
    pricePerKwh: 4000,
    status: 'active',
    connectorType: 'Type 2 / RFID',
    maxPowerKw: 22,
    rating: 4.8,
  },
];

export var MOCK_USER = {
  id: 'U001',
  fullName: 'Tran Quoc Loc',
  email: 'loc842211@gmail.com',
  phone: '0359771730',
  walletBalance: 250000,
  rfidCards: [
    { cardId: 'RFID-7F3A21', vehicleName: 'Xe may dien VinFast Klara S', isDefault: true, linked: true },
  ],
};

export var MOCK_HISTORY = [
  {
    id: 'TX1001',
    stationId: 'ST001',
    stationName: 'Tram sac Khoa CN Dien Tu - IUH',
    date: '2026-06-18T08:30:00',
    energyKwh: 2.4,
    durationMin: 65,
    cost: 8400,
    cardId: 'RFID-7F3A21',
    status: 'completed',
  },
  {
    id: 'TX1000',
    stationId: 'ST004',
    stationName: 'Tram sac bai xe Landmark 81',
    date: '2026-06-15T17:05:00',
    energyKwh: 5.1,
    durationMin: 40,
    cost: 20400,
    cardId: 'RFID-7F3A21',
    status: 'completed',
  },
  {
    id: 'TX0998',
    stationId: 'ST002',
    stationName: 'Tram sac Vincom Go Vap',
    date: '2026-06-09T12:15:00',
    energyKwh: 3.0,
    durationMin: 50,
    cost: 11400,
    cardId: 'RFID-7F3A21',
    status: 'completed',
  },
];

// Ham tao so lieu dong/ap ngau nhien gia lap du lieu cam bien tu ESP32 gui len Cloud.
// Dung function declaration truyen thong, khong dung arrow an private field.
export function generateSensorReading() {
  var targetCurrent = 6.5; // Ampere
  var targetVoltage = 220; // Volt AC
  var noiseA = (Math.random() - 0.5) * 0.6;
  var noiseV = (Math.random() - 0.5) * 3;

  var current = Math.max(0, targetCurrent + noiseA);
  var voltage = Math.max(0, targetVoltage + noiseV);
  var power = (current * voltage) / 1000; // kW

  return {
    current: Number(current.toFixed(2)),
    voltage: Number(voltage.toFixed(1)),
    power: Number(power.toFixed(2)),
    temperature: Number((35 + (Math.random() - 0.5) * 4).toFixed(1)),
  };
}
