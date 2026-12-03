import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authAPI, errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.login(form);
      login(data.token, data.user);
      toast.success('خوش آمدید');
    } catch (error) {
      toast.error(errorMessage(error, 'خطا در ورود'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="card auth-form" onSubmit={handleSubmit}>
        <h1>ورود به باربری</h1>
        <div className="form-group">
          <label htmlFor="email">ایمیل</label>
          <input id="email" type="email" name="email" value={form.email} onChange={handleChange} required dir="ltr" />
        </div>
        <div className="form-group">
          <label htmlFor="password">رمز عبور</label>
          <input id="password" type="password" name="password" value={form.password} onChange={handleChange} required dir="ltr" />
        </div>
        <button type="submit" disabled={loading}>{loading ? 'در حال ورود...' : 'ورود'}</button>
        <p className="muted">حساب ندارید؟ <Link to="/register">ثبت نام</Link></p>
      </form>
    </div>
  );
}

export default Login;
