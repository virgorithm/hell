import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Footer from '../components/Footer';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await api.post('/token/', {
        username,
        password
      });

      // SAVE TOKENS
      localStorage.setItem('access', res.data.access);
      localStorage.setItem('refresh', res.data.refresh);

      // SAVE ROLE
      const role = res.data.role;
      localStorage.setItem('role', role);
      localStorage.setItem('username', res.data.username || username);

      // For CDW users, save their assigned barangay (set during registration)
      if (role === 'cdw' && res.data.selected_barangay) {
        localStorage.setItem('selected_barangay_id', res.data.selected_barangay.id);
        localStorage.setItem('selected_barangay_name', res.data.selected_barangay.name);
      }

      redirectBasedOnRole(role);

    } catch (err) {
      console.log(err.response?.data || err);
      alert('Login failed! Check credentials.');
    }
  };

  const redirectBasedOnRole = (role) => {
    if (role === 'admin') window.location.href = '/admin';
    else if (role === 'staff') window.location.href = '/staff';
    else if (role === 'cdw') window.location.href = '/cdw';
    else if (role === 'cho') window.location.href = '/cho';
    else if (role === 'planning' || role === 'city_planning') window.location.href = '/planning';
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-1 flex-col justify-center overflow-hidden px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-sky-400/30 blur-3xl" />
        <div className="absolute -right-20 bottom-8 h-72 w-72 rounded-full bg-blue-600/25 blur-3xl" />

        <div className="relative z-10 mb-10 w-full rounded-[32px] bg-white p-8 shadow-[0_25px_80px_-35px_rgba(15,23,42,0.45)] lg:mb-0 lg:w-1/2 lg:max-w-xl">
          <div className="mb-8 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Login please</p>
            <h1 className="mt-4 text-4xl font-bold text-slate-900">Access your dashboard</h1>
            <p className="mt-3 text-sm text-slate-500">Enter your details and start your journey with us.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <label className="relative block">
              <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">✉️</span>
              <input
                type="text"
                placeholder="Input your user ID or email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                required
              />
            </label>

            <label className="relative block">
              <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🔑</span>
              <input
                type="password"
                placeholder="Input your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                required
              />
            </label>

            <div className="flex items-center justify-between text-sm text-slate-500">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Remember me
              </label>
              <Link to="/" className="font-semibold text-sky-600 hover:text-sky-700">Forgot Password?</Link>
            </div>

            <button
              type="submit"
              className="w-full rounded-3xl bg-sky-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-200/30 transition hover:bg-sky-800"
            >
              Log in
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-sky-600 hover:text-sky-700">Signup</Link>
          </p>
        </div>

        <div className="relative z-10 w-full rounded-[32px] bg-gradient-to-br from-blue-900 via-sky-800 to-sky-600 p-10 text-white shadow-[0_25px_80px_-35px_rgba(15,23,42,0.55)] lg:w-1/2 lg:max-w-xl">
          <div className="absolute right-6 top-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute left-6 bottom-12 h-16 w-16 rounded-full bg-white/10 blur-2xl" />

          <div className="relative">
            <span className="inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.35em] text-white/80">Welcome!</span>
            <h2 className="mt-8 text-4xl font-bold tracking-tight">Enter your details and start journey with us</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-sky-100/80">
              Secure access for CSWDO, CDW, CHO, and Planning teams. Login to manage daycare data, reports, and community services.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">Fast Access</p>
              <p className="mt-2 text-lg font-semibold">Smart login flow</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">Secure</p>
              <p className="mt-2 text-lg font-semibold">Role-based dashboards</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <Footer variant="public" />
      </div>
    </div>
  );
}

export default Login;
