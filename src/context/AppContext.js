import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../redux/slices/authSlice';
import { setStations } from '../redux/slices/stationSlice';
import api from '../services/api';
import { chargingService } from '../services/chargingService';
import { useApiData } from '../services/useApiData';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const dispatch = useDispatch();
  const { user: signedInUser, token } = useSelector(state => state.auth);
  const stations = useSelector(state => state.station.stations);
  const [accountRevision, setAccountRevision] = useState(0);
  const onUnauthorized = useCallback(() => dispatch(logoutUser()), [dispatch]);
  const { data: stationData, error: stationsError } = useApiData('/stations', '', 0, undefined, 60000);
  const { data: account } = useApiData(token ? '/me' : null, token, accountRevision, onUnauthorized, 30000);
  const { data: transactions, error: historyError } = useApiData(
    token ? '/me/transactions' : null, token, accountRevision, onUnauthorized, 30000
  );
  const user = account || signedInUser;
  const history = (transactions || []).filter(transaction => transaction.type === 'charging');
  const topUpHistory = (transactions || []).filter(transaction => transaction.type === 'topup');

  useEffect(() => {
    if (!stationData) return;
    dispatch(setStations(stationData.map(station => ({
      id: station.id,
      name: station.name,
      address: station.location,
      latitude: station.latitude == null || String(station.latitude).trim() === '' ? null : Number(station.latitude),
      longitude: station.longitude == null || String(station.longitude).trim() === '' ? null : Number(station.longitude),
      status: (station.status || 'unknown').toLowerCase(),
      pricePerKwh: station.price_per_kwh ?? null,
      billingScale: station.billingScale ?? 1,
      totalSlots: station.total_slots ?? 0,
      availableSlots: station.available_slots ?? 0,
      connectorType: station.connector_type,
      maxPowerKw: station.max_power_kw,
      rating: station.rating,
      updatedAt: station.updatedAt,
      deviceProtocol: station.deviceProtocol,
    }))));
  }, [dispatch, stationData]);

  async function topUp(amount, paymentMethod) {
    const response = await api.post('/payment/create-topup-url', { amount, paymentMethod });
    return response.data;
  }

  async function linkRfidCard(rfidUid, vehicleName) {
    await api.post('/me/rfid', { rfidUid, vehicleName });
    setAccountRevision(value => value + 1);
  }

  // ---------- CHARGING SESSION (real-time simulation) ----------
  var chargingSessionState = useState(null);
  var chargingSession = chargingSessionState[0];
  var setChargingSession = chargingSessionState[1];
  var sessionIntervalRef = useRef(null);
  const sessionOwner = useRef(token);
  const paymentInFlight = useRef(null);
  useEffect(() => {
    sessionOwner.current = token;
    return () => {
      sessionOwner.current = null;
      clearInterval(sessionIntervalRef.current);
    };
  }, [token]);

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
      pricePerKwh: station.pricePerKwh ?? 3500,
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
    setChargingSession({ ...session, owner: token });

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

    if (!chargingSession || chargingSession.owner !== token || !user || paymentInFlight.current ||
        ['completed', 'payment_unconfirmed'].includes(chargingSession.status)) return;

    var cost = Math.round(chargingSession.energyKwh * chargingSession.pricePerKwh);

    var payload = {
      user_id: user.id,
      station_id: chargingSession.stationId,
      energy_kwh: Number(chargingSession.energyKwh.toFixed(2)),
      duration_min: Math.max(1, Math.round(chargingSession.elapsedSec / 60)),
      cost: cost,
      card_id: chargingSession.cardId
    };

    const request = {};
    paymentInFlight.current = request;
    try {
      await chargingService.stopAndPaySession(payload);
      if (sessionOwner.current !== token) return;
      setAccountRevision(value => value + 1);
      setChargingSession(previous => previous?.owner === token ? { ...previous, status: 'completed' } : previous);
    } catch (error) {
      if (sessionOwner.current === token) {
        setChargingSession(previous => previous?.owner === token
          ? { ...previous, status: 'payment_unconfirmed' }
          : previous);
        throw error;
      }
    } finally {
      if (paymentInFlight.current === request) paymentInFlight.current = null;
    }
  }

  function clearChargingSession() {
    setChargingSession(null);
  }

  var value = {
    user,
    token,
    onUnauthorized,
    topUp,
    linkRfidCard,
    stations,
    stationsError,
    history,
    topUpHistory,
    transactionsLoaded: transactions !== null,
    historyError,
    chargingSession: chargingSession?.owner === token ? chargingSession : null,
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
