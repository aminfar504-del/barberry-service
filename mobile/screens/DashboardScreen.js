import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ordersAPI, errorMessage, VEHICLE_LABELS, STATUS_LABELS } from '../services/api';
import { useAuth } from '../context/AuthContext';
import styles from './styles';

const EMPTY_ORDER = { pickup_location: '', delivery_location: '', cargo_weight: '', price: '', vehicle_type: 'nissan' };
const DRIVER_NEXT = { accepted: 'in_transit', in_transit: 'delivered' };

function Button({ title, onPress, disabled, variant }) {
  const style = [styles.button, variant === 'danger' && styles.buttonDanger, variant === 'secondary' && styles.buttonSecondary];
  return (
    <TouchableOpacity style={[...style, disabled && styles.disabled, { paddingHorizontal: 14 }]} onPress={onPress} disabled={disabled}>
      <Text style={variant === 'secondary' ? styles.buttonTextDark : styles.buttonText}>{title}</Text>
    </TouchableOpacity>
  );
}

function OrderCard({ order, children }) {
  return (
    <View style={styles.card}>
      <Text style={[styles.cardText, { fontWeight: '700' }]}>
        سفارش #{order.id} - {STATUS_LABELS[order.status] || order.status}
      </Text>
      <Text style={styles.cardText}>مبدا: {order.pickup_location}</Text>
      <Text style={styles.cardText}>مقصد: {order.delivery_location}</Text>
      <Text style={styles.cardText}>
        بار: {Number(order.cargo_weight)} کیلوگرم، {VEHICLE_LABELS[order.vehicle_type] || order.vehicle_type}
      </Text>
      <Text style={styles.cardText}>کرایه: {Number(order.price).toLocaleString('fa-IR')} تومان</Text>
      {order.driver_name ? <Text style={styles.cardText}>راننده: {order.driver_name}</Text> : null}
      {children ? <View style={styles.row}>{children}</View> : null}
    </View>
  );
}

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const isDriver = user?.user_type === 'driver';
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(EMPTY_ORDER);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await ordersAPI.list();
      setOrders(data);
    } catch (error) {
      Alert.alert('خطا', errorMessage(error, 'خطا در بارگیری سفارشات'));
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
      await fetchOrders();
    } catch (error) {
      Alert.alert('خطا', errorMessage(error, 'خطا در انجام عملیات'));
    } finally {
      setBusy(false);
    }
  };

  const createOrder = () => {
    if (!form.pickup_location || !form.delivery_location || !form.cargo_weight || !form.price) {
      Alert.alert('خطا', 'همه فیلدها را پر کنید');
      return;
    }
    run(async () => {
      await ordersAPI.create(form);
      setForm(EMPTY_ORDER);
    });
  };

  const openOrders = orders.filter((o) => o.status === 'pending' && !o.driver_id);
  const myOrders = isDriver ? orders.filter((o) => o.driver_id === user.id) : orders;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View style={styles.topbar}>
        <Text style={[styles.title, { marginBottom: 0 }]}>{user?.name}</Text>
        <Button title="خروج" variant="secondary" onPress={signOut} />
      </View>

      {!isDriver && (
        <>
          <Text style={styles.heading}>سفارش جدید</Text>
          <TextInput style={styles.input} placeholder="مبدا" value={form.pickup_location} onChangeText={set('pickup_location')} />
          <TextInput style={styles.input} placeholder="مقصد" value={form.delivery_location} onChangeText={set('delivery_location')} />
          <TextInput style={styles.input} placeholder="وزن بار (کیلوگرم)" keyboardType="numeric" value={form.cargo_weight} onChangeText={set('cargo_weight')} />
          <TextInput style={styles.input} placeholder="کرایه (تومان)" keyboardType="numeric" value={form.price} onChangeText={set('price')} />
          <View style={styles.chips}>
            {Object.entries(VEHICLE_LABELS).map(([value, label]) => {
              const active = form.vehicle_type === value;
              return (
                <TouchableOpacity key={value} style={[styles.chip, active && styles.chipActive]} onPress={() => set('vehicle_type')(value)}>
                  <Text style={active ? styles.chipTextActive : styles.chipText}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Button title="ثبت سفارش" onPress={createOrder} disabled={busy} />
        </>
      )}

      {isDriver && (
        <>
          <Text style={styles.heading}>سفارشات در انتظار راننده</Text>
          {openOrders.length === 0 ? (
            <Text style={styles.muted}>سفارش بازی وجود ندارد</Text>
          ) : (
            openOrders.map((o) => (
              <OrderCard key={o.id} order={o}>
                <Button title="پذیرفتن" disabled={busy} onPress={() => run(() => ordersAPI.accept(o.id))} />
              </OrderCard>
            ))
          )}
        </>
      )}

      <Text style={styles.heading}>{isDriver ? 'سفارشات من' : 'سفارشات شما'}</Text>
      {myOrders.length === 0 ? (
        <Text style={styles.muted}>سفارشی وجود ندارد</Text>
      ) : (
        myOrders.map((o) => (
          <OrderCard key={o.id} order={o}>
            {isDriver && DRIVER_NEXT[o.status] ? (
              <Button
                title={DRIVER_NEXT[o.status] === 'in_transit' ? 'بار را تحویل گرفتم' : 'بار تحویل داده شد'}
                disabled={busy}
                onPress={() => run(() => ordersAPI.updateStatus(o.id, DRIVER_NEXT[o.status]))}
              />
            ) : null}
            {['pending', 'accepted'].includes(o.status) ? (
              <Button title="لغو" variant="danger" disabled={busy} onPress={() => run(() => ordersAPI.updateStatus(o.id, 'cancelled'))} />
            ) : null}
          </OrderCard>
        ))
      )}
    </ScrollView>
  );
}
