import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api';

const priorityClasses = {
  high: 'border-rose-200 bg-rose-50 text-rose-700',
  medium: 'border-amber-200 bg-amber-50 text-amber-700',
  low: 'border-slate-200 bg-slate-50 text-slate-700',
};

function NotificationHighlights({ title = 'Attention Now', compact = false }) {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const basePath = location.pathname.startsWith('/admin') ? '/admin' : `/${location.pathname.split('/')[1] || 'staff'}`;

  useEffect(() => {
    let isMounted = true;

    async function loadNotifications() {
      try {
        setLoading(true);
        const response = await api.get('/notifications/');
        if (!isMounted) {
          return;
        }
        setNotifications((response.data?.notifications || []).slice(0, compact ? 3 : 5));
        setUnreadCount(response.data?.unread_count || 0);
      } catch (error) {
        console.error('Failed to load notification highlights', error);
        if (isMounted) {
          setNotifications([]);
          setUnreadCount(0);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, [compact]);

  return (
    <section className="rounded-[26px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-[#0f4b94]">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">Priority alerts and recent operational signals for your account.</p>
        </div>
        <div className="rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
          {unreadCount} unread
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
            Loading alert highlights...
          </div>
        ) : null}

        {!loading && notifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
            No active notification highlights right now.
          </div>
        ) : null}

        {notifications.map((notification) => (
          <Link
            key={notification.id}
            to={notification.link || '#'}
            className={`block rounded-2xl border px-4 py-4 transition hover:border-sky-300 hover:bg-sky-50 ${priorityClasses[notification.priority] || priorityClasses.low}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{notification.title}</p>
                <p className="mt-1 text-sm opacity-90">{notification.message}</p>
              </div>
              <span className="rounded-full bg-white/80 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]">
                {notification.category}
              </span>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-5">
        <Link
          to={`${basePath}/notifications`}
          className="inline-flex rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700"
        >
          Open Notification Center
        </Link>
      </div>
    </section>
  );
}

export default NotificationHighlights;
