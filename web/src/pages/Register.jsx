import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authAPI, errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Register() {
  const { login } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', user_type: 'customer' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.register(form);
      login(data.token, data.user);
      toast.success('ثبت نام انجام شد');
    } catch (error) {
      toast.error(errorMessage(error, 'خطا در ثبت نام'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="card auth-form" onSubmit={handleSubmit}>
        <h1>ثبت نام</h1>
        <div className="form-group">
          <label htmlFor="name">نام و نام خانوادگی</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="email">ایمیل</label>
          <input id="email" type="email" name="email" value={form.email} onChange={handleChange} required dir="ltr" />
        </div>
        <div className="form-group">
          <label htmlFor="phone">شماره موبایل</label>
          <input id="phone" type="tel" name="phone" value={form.phone} onChange={handleChange} required dir="ltr" placeholder="+989123456789" />
        </div>
        <div className="form-group">
          <label htmlFor="password">رمز عبور (حداقل ۸ کاراکتر)</label>
          <input id="password" type="password" name="password" minLength={8} value={form.password} onChange={handleChange} required dir="ltr" />
        </div>
        <div className="form-group">
          <label htmlFor="user_type">نوع حساب</label>
          <select id="user_type" name="user_type" value={form.user_type} onChange={handleChange}>
            <option value="customer">مشتری (سفارش‌دهنده)</option>
            <option value="driver">راننده</option>
          </select>
        </div>
        <button type="submit" disabled={loading}>{loading ? 'در حال ثبت...' : 'ثبت نام'}</button>
        <p className="muted">حساب دارید؟ <Link to="/login">ورود</Link></p>
      </form>
    </div>
  );
}

export default Register;
