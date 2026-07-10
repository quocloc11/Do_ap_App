// src/context/AppContext.js
import React, { createContext, useContext, useState, useRef } from 'react';
import {
  MOCK_STATIONS,
  MOCK_USER,
  MOCK_HISTORY,
  generateSensorReading,
} from './mockData';

// NOTE: setInterval/clearInterval o day la global function cua JS runtime (Hermes),
// KHONG phai window.setInterval cua browser. Tren React Native dieu nay hoan toan an toan.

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

  function login(email, password) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (!email || !password) {
          reject(new Error('Vui long nhap email va mat khau'));
          return;
        }
        setUser(Object.assign({}, MOCK_USER, { email: email }));
        setIsLoggedIn(true);
        resolve(true);
      }, 600);
    });
  }

  function register(fullName, email, phone, password) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (!fullName || !email || !phone || !password) {
          reject(new Error('Vui long dien day du thong tin'));
          return;
        }
        setUser(
          Object.assign({}, MOCK_USER, {
            fullName: fullName,
            email: email,
            phone: phone,
            walletBalance: 0,
            rfidCards: [],
          })
        );
        setIsLoggedIn(true);
        resolve(true);
      }, 600);
    });
  }

  function logout() {
    setIsLoggedIn(false);
    setUser(null);
  }

  // ---------- WALLET ----------
  function topUp(amount) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        setUser(function (prev) {
          return Object.assign({}, prev, { walletBalance: prev.walletBalance + amount });
        });
        resolve(true);
      }, 800);
    });
  }

  function deductWallet(amount) {
    setUser(function (prev) {
      return Object.assign({}, prev, { walletBalance: Math.max(0, prev.walletBalance - amount) });
    });
  }

  // ---------- RFID ----------
  function linkRfidCard(cardId, vehicleName) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (!cardId || cardId.length < 4) {
          reject(new Error('Ma the RFID khong hop le'));
          return;
        }
        setUser(function (prev) {
          var prevCards = prev.rfidCards || [];
          var newCard = {
            cardId: cardId,
            vehicleName: vehicleName || 'Xe chua dat ten',
            isDefault: prevCards.length === 0,
            linked: true,
          };
          return Object.assign({}, prev, { rfidCards: prevCards.concat([newCard]) });
        });
        resolve(true);
      }, 700);
    });
  }

  // ---------- STATIONS ----------
  var stationsState = useState(MOCK_STATIONS);
  var stations = stationsState[0];

  // ---------- HISTORY ----------
  var historyState = useState(MOCK_HISTORY);
  var history = historyState[0];
  var setHistory = historyState[1];

  function addHistoryRecord(record) {
    setHistory(function (prev) {
      return [record].concat(prev);
    });
  }

  // ---------- CHARGING SESSION (real-time simulation) ----------
  var chargingSessionState = useState(null);
  var chargingSession = chargingSessionState[0];
  var setChargingSession = chargingSessionState[1];
  var sessionIntervalRef = useRef(null);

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
      status: 'charging', // charging | overload_protect | completed | stopped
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

        // Gia lap bao ve qua tai: neu dong vuot 9A thi tu ngat ro-le
        var isOverload = reading.current > 9;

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

  function stopChargingSession() {
    if (sessionIntervalRef.current) {
      clearInterval(sessionIntervalRef.current);
      sessionIntervalRef.current = null;
    }
    setChargingSession(function (prev) {
      if (!prev) return prev;
      var cost = Math.round(prev.energyKwh * prev.pricePerKwh);
      var record = {
        id: 'TX' + String(Date.now()).slice(-6),
        stationId: prev.stationId,
        stationName: prev.stationName,
        date: new Date().toISOString(),
        energyKwh: Number(prev.energyKwh.toFixed(2)),
        durationMin: Math.max(1, Math.round(prev.elapsedSec / 60)),
        cost: cost,
        cardId: prev.cardId,
        status: 'completed',
      };
      addHistoryRecord(record);
      deductWallet(cost);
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
