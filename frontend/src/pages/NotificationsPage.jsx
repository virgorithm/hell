import React, { useEffect, useMemo, useState } from 'react';
import api from '../api';

const statusOptions = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
  { value: 'active', label: 'Active' },
];

const priorityClasses = {
  high: 'border-rose-200 bg-rose-50 text-rose-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-700',
  low: 'border-slate-200 bg-slate-50 text-slate-700',
};

function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState({ notifications: [], unread_count: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchNotifications() {
      setLoading(true);
      try {
        const response = await api.get('/notifications/all/', {
          params: {
            status: statusFilter,
            category: categoryFilter,
          },
        });
        if (isMounted) {
          setData(response.data || { notifications: [], unread_count: 0, total: 0 });
        }
      } catch (error) {
        console.error('Failed to load notifications page', error);
        if (isMounted) {
          setData({ notifications: [], unread_count: 0, total: 0 });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchNotifications();

    return () => {
      isMounted = false;
    };
  }, [statusFilter, categoryFilter]);

  const categories = useMemo(() => {
    const values = Array.from(new Set((data.notifications || []).map((item) => item.category))).sort();
    return values;
  }, [data.notifications]);

  const handleStatusChange = (event) => {
    setStatusFilter(event.target.value);
  };

  const handleCategoryChange = (event) => {
    setCategoryFilter(event.target.value);
  };

  const handleMarkRead = async (notificationId) => {
    setSaving(true);
    try {
      await api.post(`/notifications/${notificationId}/mark-read/`);
      setData((current) => ({
        ...current,
        unread_count: Math.max(0, current.unread_count - 1),
        notifications: current.notifications.map((item) =>
          item.id === notificationId ? { ...item, is_read: true, read_at: new Date().toISOString() } : item
        ),
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkUnread = async (notificationId) => {
    setSaving(true);
    try {
      await api.post(`/notifications/${notificationId}/mark-unread/`);
      setData((current) => ({
        ...current,
        unread_count: current.unread_count + 1,
        notifications: current.notifications.map((item) =>
          item.id === notificationId ? { ...item, is_read: false, read_at: null } : item
        ),
      }));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkAllRead = async () => {
    setSaving(true);
    try {
      await api.post('/notifications/mark-all-read/');
      setData((current) => ({
        ...current,
        unread_count: 0,
        notifications: current.notifications.map((item) => ({ ...item, is_read: true })),
      }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Notifications</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">Notification Center</h1>
            <p className="mt-3 text-slate-600">
              Review alerts, manage what you have already seen, and keep track of important operational activity.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="rounded-2xl bg-slate-50 px-5 py-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Unread</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{data.unread_count}</p>
            </div>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={saving || data.unread_count === 0}
              className="rounded-2xl bg-sky-600 px-5 py-4 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-sky-300"
            >
              Mark All Read
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-[#0f4b94]">Filters</h2>
            <p className="mt-2 text-sm text-slate-500">Switch between unread, read, and active alerts or focus on one category.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select value={statusFilter} onChange={handleStatusChange} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <select value={categoryFilter} onChange={handleCategoryChange} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
              Loading notifications...
            </div>
          ) : null}

          {!loading && data.notifications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No notifications match the current filters.
            </div>
          ) : null}

          {data.notifications.map((notification) => (
            <article key={notification.id} className={`rounded-[24px] border p-5 ${priorityClasses[notification.priority] || priorityClasses.low}`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                      {notification.category}
                    </span>
                    <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                      {notification.priority}
                    </span>
                    <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                      {notification.is_read ? 'Read' : 'Unread'}
                    </span>
                    {!notification.is_active ? (
                      <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                        Archived
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-slate-900">{notification.title}</h3>
                  <p className="mt-2 text-sm text-slate-700">{notification.message}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    Created: {new Date(notification.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                  {notification.link ? (
                    <a href={notification.link} className="rounded-xl bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800">
                      Open Link
                    </a>
                  ) : null}
                  {notification.is_read ? (
                    <button
                      type="button"
                      onClick={() => handleMarkUnread(notification.id)}
                      disabled={saving}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Mark Unread
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notification.id)}
                      disabled={saving}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default NotificationsPage;
