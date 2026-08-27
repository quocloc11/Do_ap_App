// src/context/AppContext.js
import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { db } from '../firebase'; // Đường dẫn trỏ tới file firebase.js của bạn
import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  onSnapshot,
  getDoc,
  Timestamp
} from 'firebase/firestore';
import { chargingService } from '../services/chargingService';
var AppContext = createContext(null);

export function AppProvider(props) {
  var children = props.children;

  // ---------- AUTH ----------
  var isLoggedInState = useState(false);
  var isLoggedIn = isLoggedInState[0];
  var setIsLoggedIn = isLoggedInState[1];

  var userState = useState(null);
  var user = userState[0];
  var setUser = userState[1];

  // ID user mặc định trên Firestore tương ứng với seedData của bạn (U001)
  const currentUserId = "U001";

  // Sửa lại hàm login để tự động kéo thông tin user 'U001' từ Firestore về ngay khi đăng nhập
  function login(email, password) {
    return new Promise(function (resolve, reject) {
      setTimeout(async function () {
        if (!email || !password) {
          reject(new Error('Vui long nhap email va mat khau'));
          return;
        }
        try {
          // Lấy trực tiếp document U001 từ Firestore xuống App
          const userDocRef = doc(db, "Users", currentUserId);
          const docSnap = await getDoc(userDocRef);

          if (docSnap.exists()) {
            setUser({ id: docSnap.id, ...docSnap.data() });
          } else {
            // Nếu không tìm thấy U001, gán dữ liệu mặc định tránh lỗi null
            setUser({ id: currentUserId, rfid_cards: [], wallet_balance: 0 });
          }

          setIsLoggedIn(true);
          resolve(true);
        } catch (error) {
          console.error("Lỗi đăng nhập lấy user:", error);
          reject(error);
        }
      }, 600);
    });
  }

  function register(fullName, email, phone, password) {
    return new Promise(function (resolve, reject) {
      setTimeout(async function () {
        if (!fullName || !email || !phone || !password) {
          reject(new Error('Vui long dien day du thong tin'));
          return;
        }
        try {
          // Tạo user mới trực tiếp lên Firestore collection Users
          const newUserRef = doc(db, "Users", "U_" + Date.now());
          const userData = {
            full_name: fullName,
            email: email,
            phone: phone,
            wallet_balance: 0,
            rfid_cards: []
          };
          await setDoc(newUserRef, userData);
          setUser({ id: newUserRef.id, ...userData });
          setIsLoggedIn(true);
          resolve(true);
        } catch (err) {
          reject(err);
        }
      }, 600);
    });
  }

  function logout() {
    setIsLoggedIn(false);
    setUser(null);
  }

  // ---------- WALLET ----------
  function topUp(amount) {
    return new Promise(async function (resolve, reject) {
      try {
        if (!user) return reject(new Error('Chua dang nhap'));
        const newBalance = (user.wallet_balance || user.walletBalance || 0) + amount;
        const userRef = doc(db, "Users", user.id || currentUserId);

        await updateDoc(userRef, {
          wallet_balance: newBalance
        });

        resolve(true);
      } catch (error) {
        console.error("Lỗi nạp tiền:", error);
        reject(error);
      }
    });
  }

  function deductWallet(amount) {
    // Sẽ được gọi tự động khi thanh toán phiên sạc
    if (!user) return;
    const currentBal = user.wallet_balance || user.walletBalance || 0;
    const newBalance = Math.max(0, currentBal - amount);
    const userRef = doc(db, "Users", user.id || currentUserId);
    updateDoc(userRef, { wallet_balance: newBalance });
  }

  // ---------- RFID ----------
  function linkRfidCard(cardId, vehicleName) {
    return new Promise(async function (resolve, reject) {
      try {
        if (!cardId || cardId.length < 4) {
          reject(new Error('Ma the RFID khong hop le'));
          return;
        }
        const existingCards = user.rfid_cards || [];
        const newCard = {
          card_id: cardId,
          vehicle_name: vehicleName || 'Xe chua dat ten',
          isDefault: existingCards.length === 0,
        };
        const updatedCards = existingCards.concat([newCard]);

        const userRef = doc(db, "Users", user.id || currentUserId);
        await updateDoc(userRef, { rfid_cards: updatedCards });

        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  }

  // ---------- STATIONS (Đồng bộ real-time từ Firebase) ----------
  var stationsState = useState([]);
  var stations = stationsState[0];
  var setStations = stationsState[1];

  useEffect(() => {
    // Lắng nghe danh sách trạm sạc thay đổi từ Web Admin hoặc thực tế
    const unsubscribe = onSnapshot(collection(db, "Stations"), (snapshot) => {
      const list = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name,
          location: data.location,
          latitude: data.latitude,
          longitude: data.longitude,
          status: data.status,
          pricePerKwh: data.price_per_kwh,
          totalSlots: data.total_slots,
          availableSlots: data.available_slots,
        };
      });
      setStations(list);
    }, (error) => {
      console.error("Lỗi tải danh sách trạm từ Firestore: ", error);
    });

    return () => unsubscribe();
  }, []);

  // ---------- HISTORY (Đồng bộ từ collection Transactions trên Firestore) ----------
  var historyState = useState([]);
  var history = historyState[0];
  var setHistory = historyState[1];

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "Transactions"), (snapshot) => {
      const list = snapshot.docs.map(docSnap => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          stationId: d.station_id,
          stationName: d.station_name,
          date: d.date?.toDate ? d.date.toDate().toISOString() : new Date().toISOString(),
          energyKwh: d.energy_kwh,
          durationMin: d.duration_min,
          cost: d.cost,
          cardId: d.card_id,
          status: d.status,
        };
      });
      // Sắp xếp lịch sử mới nhất lên đầu
      setHistory(list);
    }, (error) => {
      console.error("Lỗi tải lịch sử giao dịch: ", error);
    });

    return () => unsubscribe();
  }, []);

  // ---------- CHARGING SESSION (real-time simulation) ----------
  var chargingSessionState = useState(null);
  var chargingSession = chargingSessionState[0];
  var setChargingSession = chargingSessionState[1];
  var sessionIntervalRef = useRef(null);

  // Hàm sinh thông số cảm biến giả lập (giữ nguyên để test app mobile mượt mà)
  function generateSensorReading() {
    return {
      voltage: 220 + Math.floor(Math.random() * 5),
      current: 5 + parseFloat((Math.random() * 3).toFixed(2)),
      power: 1.2 + parseFloat((Math.random() * 0.5).toFixed(2)),
      temperature: 35 + Math.floor(Math.random() * 4),
    };
  }

  function startChargingSession(station, cardId) {
    var session = {
      stationId: station.id,
      stationName: station.name,
      pricePerKwh: station.pricePerKwh,
      cardId: cardId,
      startTime: new Date().toISOString(),
      elapsedSec: 0,
      energyKwh: 0,
      current: 0,
      voltage: 0,
      power: 0,
      temperature: 35,
      status: 'charging',
    };
    setChargingSession(session);

    if (sessionIntervalRef.current) {
      clearInterval(sessionIntervalRef.current);
    }

    sessionIntervalRef.current = setInterval(function () {
      setChargingSession(function (prev) {
        if (!prev || prev.status !== 'charging') return prev;

        var reading = generateSensorReading();
        var newElapsed = prev.elapsedSec + 1;
        var energyIncrement = reading.power * (1 / 3600);
        var newEnergy = prev.energyKwh + energyIncrement;

        var isOverload = reading.current > 9;

        if (isOverload && prev.status !== 'overload_protect') {
          console.log(' [FIREBASE SYNC] Push Error Log: Overcurrent detected at station ' + prev.stationId);
          // Có thể đẩy ErrorLog lên Firestore ở đây nếu muốn
        }

        return Object.assign({}, prev, {
          elapsedSec: newElapsed,
          energyKwh: newEnergy,
          current: reading.current,
          voltage: reading.voltage,
          power: reading.power,
          temperature: reading.temperature,
          status: isOverload ? 'overload_protect' : 'charging',
        });
      });
    }, 1000);
  }

  async function stopChargingSession() {
    if (sessionIntervalRef.current) {
      clearInterval(sessionIntervalRef.current);
      sessionIntervalRef.current = null;
    }

    if (!chargingSession) return;

    var cost = Math.round(chargingSession.energyKwh * chargingSession.pricePerKwh);

    var payload = {
      user_id: user ? user.id : "U001",
      station_id: chargingSession.stationId,
      energy_kwh: Number(chargingSession.energyKwh.toFixed(2)),
      duration_min: Math.max(1, Math.round(chargingSession.elapsedSec / 60)),
      cost: cost,
      card_id: chargingSession.cardId
    };

    try {
      // Gọi Backend Node.js xử lý (Server sẽ tự động trừ tiền ví và lưu lịch sử an toàn)
      const result = await chargingService.stopAndPaySession(payload);
      console.log("✅ [BACKEND SUCCESS]:", result.message);

      // Cập nhật state local trên app...
      deductWallet(cost);
    } catch (error) {
      console.error("❌ Thanh toán thất bại:", error.message);
    }

    setChargingSession(function (prev) {
      if (!prev) return prev;
      return Object.assign({}, prev, { status: 'completed' });
    });
  }

  function clearChargingSession() {
    setChargingSession(null);
  }

  var value = {
    isLoggedIn: isLoggedIn,
    user: user,
    login: login,
    register: register,
    logout: logout,
    topUp: topUp,
    deductWallet: deductWallet,
    linkRfidCard: linkRfidCard,
    stations: stations,
    history: history,
    chargingSession: chargingSession,
    startChargingSession: startChargingSession,
    stopChargingSession: stopChargingSession,
    clearChargingSession: clearChargingSession,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  var ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp phai duoc dung trong AppProvider');
  }
  return ctx;
}