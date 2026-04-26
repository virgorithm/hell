import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import Footer from '../components/Footer';

const roleOptions = [
  { value: 'staff', label: 'CSWDO Staff' },
  { value: 'cdw', label: 'CDW' },
  { value: 'cho', label: 'CHO' },
  { value: 'planning', label: 'City Planning' },
];

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    role: 'staff',
    password: '',
    confirm_password: '',
    barangay_id: '',
  });
  const [barangays, setBarangays] = useState([]);

  useEffect(() => {
    // Fetch barangays when component mounts
    const fetchBarangays = async () => {
      try {
        const response = await api.get('/barangays/');
        setBarangays(response.data);
      } catch (error) {
        console.error('Failed to fetch barangays:', error);
      }
    };
    fetchBarangays();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (formData.password.length < 8) {
      alert('Password must be at least 8 characters long.');
      return;
    }

    if (formData.confirm_password.length < 8) {
      alert('Confirm password must be at least 8 characters long.');
      return;
    }

    if (formData.password !== formData.confirm_password) {
      alert('Passwords do not match.');
      return;
    }

    // Check if barangay is required for CDW
    if (formData.role === 'cdw' && !formData.barangay_id) {
      alert('Please select a barangay for CDW role.');
      return;
    }

    const submitData = { ...formData };
    if (formData.role !== 'cdw') {
      delete submitData.barangay_id; // Remove barangay_id if not CDW
    }

    try {
      await api.post('/register/', submitData);
      alert('Registration successful. You can now log in.');
      window.location.href = '/';
    } catch (err) {
      console.log(err.response?.data || err);

      if (!err.response) {
        alert('Registration failed because the app could not reach the server.');
        return;
      }

      const errors = err.response.data;
      const firstError = Object.values(errors).flat()[0];
      const message = Array.isArray(firstError) ? firstError[0] : firstError;
      alert(message || 'Registration failed. Please check your details.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-1 flex-col justify-center overflow-hidden px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="absolute -left-16 top-16 h-72 w-72 rounded-full bg-sky-400/25 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-blue-700/20 blur-3xl" />

        <div className="relative z-10 mb-10 w-full rounded-[32px] bg-white p-8 shadow-[0_25px_80px_-35px_rgba(15,23,42,0.45)] lg:mb-0 lg:w-1/2 lg:max-w-xl">
          <div className="mb-8 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Create account</p>
            <h1 className="mt-4 text-4xl font-bold text-slate-900">Register your team</h1>
            <p className="mt-3 text-sm text-slate-500">Set up a secure CSWDO user account for your role.</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="relative block">
                <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">👤</span>
                <input
                  type="text"
                  name="username"
                  placeholder="Username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                />
              </label>

              <label className="relative block">
                <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">✉️</span>
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                />
              </label>
            </div>

            <label className="relative block">
              <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🏷️</span>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
              >
                {roleOptions.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            {formData.role === 'cdw' && (
              <label className="relative block">
                <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🏘️</span>
                <select
                  name="barangay_id"
                  value={formData.barangay_id}
                  onChange={handleChange}
                  required={formData.role === 'cdw'}
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                >
                  <option value="">Select your barangay...</option>
                  {barangays.map((barangay) => (
                    <option key={barangay.id} value={barangay.id}>
                      {barangay.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="relative block">
                <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🔒</span>
                <input
                  type="password"
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                />
              </label>

              <label className="relative block">
                <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🔒</span>
                <input
                  type="password"
                  name="confirm_password"
                  placeholder="Confirm Password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  required
                  className="w-full rounded-3xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white"
                />
              </label>
            </div>

            <p className="text-sm text-slate-500">Password must be at least 8 characters.</p>

            <button
              type="submit"
              className="w-full rounded-3xl bg-sky-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-200/30 transition hover:bg-sky-800"
            >
              Register
            </button>

            <p className="text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link to="/" className="font-semibold text-sky-600 hover:text-sky-700">Login</Link>
            </p>
          </form>
        </div>

        <div className="relative z-10 w-full rounded-[32px] bg-gradient-to-br from-blue-900 via-sky-800 to-sky-600 p-10 text-white shadow-[0_25px_80px_-35px_rgba(15,23,42,0.55)] lg:w-1/2 lg:max-w-xl">
          <div className="absolute right-10 top-10 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute left-8 bottom-8 h-20 w-20 rounded-full bg-white/10 blur-2xl" />

          <div className="relative">
            <span className="inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.35em] text-white/80">Role-based access</span>
            <h2 className="mt-8 text-4xl font-bold tracking-tight">Join the system with the right unit role</h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-sky-100/90">
              Register a secure account for CSWDO staff, CDW, CHO, or City Planning. Admin accounts remain protected and are managed separately.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">Available roles</p>
              <p className="mt-2 text-2xl font-bold">Staff, CDW, CHO, Planning</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5">
              <p className="text-xs uppercase tracking-[0.2em] text-sky-100/80">Secure access</p>
              <p className="mt-2 text-2xl font-bold">Role-based dashboards</p>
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

export default Register;
