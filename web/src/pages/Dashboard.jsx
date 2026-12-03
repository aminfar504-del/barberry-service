import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ordersAPI, errorMessage, VEHICLE_LABELS, STATUS_LABELS } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMPTY_ORDER = {
  pickup_location: '',
  delivery_location: '',
  cargo_weight: '',
  cargo_description: '',
  vehicle_type: 'nissan',
  price: '',
};

// Next step a driver can take on an order they hold
const DRIVER_NEXT = { accepted: 'in_transit', in_transit: 'delivered' };

function OrderCard({ order, children }) {
  return (
    <div className="card order-card">
      <div className="order-head">
        <strong>سفارش #{order.id}</strong>
        <span className={`badge status-${order.status}`}>{STATUS_LABELS[order.status] || order.status}</span>
      </div>
      <p><strong>مبدا:</strong> {order.pickup_location}</p>
      <p><strong>مقصد:</strong> {order.delivery_location}</p>
      <p><strong>بار:</strong> {Number(order.cargo_weight)} کیلوگرم، {VEHICLE_LABELS[order.vehicle_type] || order.vehicle_type}</p>
      {order.cargo_description && <p><strong>توضیحات:</strong> {order.cargo_description}</p>}
      <p><strong>کرایه:</strong> {Number(order.price).toLocaleString('fa-IR')} تومان</p>
      {order.driver_name && <p><strong>راننده:</strong> {order.driver_name}</p>}
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

function Dashboard() {
  const { user, logout } = useAuth();
  const isDriver = user.user_type === 'driver';
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(EMPTY_ORDER);
  const [busy, setBusy] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const { data } = await ordersAPI.list();
      setOrders(data);
    } catch (error) {
      toast.error(errorMessage(error, 'خطا در بارگیری سفارشات'));
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const run = async (action, success) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      await fetchOrders();
    } catch (error) {
      toast.error(errorMessage(error, 'خطا در انجام عملیات'));
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    run(async () => {
      await ordersAPI.create(form);
      setForm(EMPTY_ORDER);
    }, 'سفارش ثبت شد');
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openOrders = orders.filter((o) => o.status === 'pending' && !o.driver_id);
  const myOrders = isDriver ? orders.filter((o) => o.driver_id === user.id) : orders;

  return (
    <div className="page">
      <header className="topbar">
        <h1>باربری - {user.name}</h1>
        <nav>
          {isDriver && <Link to="/driver">خودروها و مدارک من</Link>}
          <button className="btn-secondary" onClick={logout}>خروج</button>
        </nav>
      </header>

      {!isDriver && (
        <section>
          <h2>سفارش جدید</h2>
          <form className="card grid-form" onSubmit={handleCreate}>
            <div className="form-group">
              <label htmlFor="pickup_location">مبدا</label>
              <input id="pickup_location" name="pickup_location" value={form.pickup_location} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="delivery_location">مقصد</label>
              <input id="delivery_location" name="delivery_location" value={form.delivery_location} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="cargo_weight">وزن بار (کیلوگرم)</label>
              <input id="cargo_weight" type="number" min="1" name="cargo_weight" value={form.cargo_weight} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="vehicle_type">نوع خودرو</label>
              <select id="vehicle_type" name="vehicle_type" value={form.vehicle_type} onChange={handleChange}>
                {Object.entries(VEHICLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="price">کرایه (تومان)</label>
              <input id="price" type="number" min="0" name="price" value={form.price} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="cargo_description">توضیحات بار</label>
              <input id="cargo_description" name="cargo_description" value={form.cargo_description} onChange={handleChange} />
            </div>
            <button type="submit" disabled={busy}>ثبت سفارش</button>
          </form>
        </section>
      )}

      {isDriver && (
        <section>
          <h2>سفارشات در انتظار راننده</h2>
          {openOrders.length === 0 ? <p className="muted">سفارش بازی وجود ندارد</p> : (
            <div className="cards">
              {openOrders.map((o) => (
                <OrderCard key={o.id} order={o}>
                  <button disabled={busy} onClick={() => run(() => ordersAPI.accept(o.id), 'سفارش پذیرفته شد')}>
                    پذیرفتن
                  </button>
                </OrderCard>
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        <h2>{isDriver ? 'سفارشات من' : 'سفارشات شما'}</h2>
        {myOrders.length === 0 ? <p className="muted">سفارشی وجود ندارد</p> : (
          <div className="cards">
            {myOrders.map((o) => (
              <OrderCard key={o.id} order={o}>
                {isDriver && DRIVER_NEXT[o.status] && (
                  <button disabled={busy} onClick={() => run(() => ordersAPI.updateStatus(o.id, DRIVER_NEXT[o.status]), 'وضعیت به‌روز شد')}>
                    {DRIVER_NEXT[o.status] === 'in_transit' ? 'بار را تحویل گرفتم' : 'بار تحویل داده شد'}
                  </button>
                )}
                {['pending', 'accepted'].includes(o.status) && (
                  <button className="btn-danger" disabled={busy} onClick={() => run(() => ordersAPI.updateStatus(o.id, 'cancelled'), 'سفارش لغو شد')}>
                    لغو
                  </button>
                )}
              </OrderCard>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
