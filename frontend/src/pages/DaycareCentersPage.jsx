import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

function DaycareCentersPage() {
  const [barangays, setBarangays] = useState([]);
  const [cdcs, setCdcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBarangay, setSelectedBarangay] = useState('');

  const loadData = () => {
    const authToken = localStorage.getItem('access');
    const requestHeaders = authToken
      ? { Authorization: `Bearer ${authToken}` }
      : {};

    setLoading(true);
    Promise.all([
      api.get('/barangays/', { headers: requestHeaders }),
      api.get('/cdcs/', { headers: requestHeaders }),
    ])
      .then(([barangaysRes, cdcsRes]) => {
        setBarangays(barangaysRes.data || []);
        setCdcs(cdcsRes.data || []);
      })
      .catch((err) => {
        console.log(err);
        alert('Failed to load CDC directory data.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredCdcs = cdcs.filter((cdc) => {
    const matchesSearch = !normalizedSearch
      || cdc.name?.toLowerCase().includes(normalizedSearch)
      || cdc.barangay_name?.toLowerCase().includes(normalizedSearch);
    const matchesBarangay = !selectedBarangay || String(cdc.barangay) === selectedBarangay;

    return matchesSearch && matchesBarangay;
  });

  const totalCapacity = filteredCdcs.reduce((sum, cdc) => sum + (Number(cdc.max_capacity) || 0), 0);
  const totalEnrollment = filteredCdcs.reduce((sum, cdc) => sum + (Number(cdc.current_enrollment) || 0), 0);
  const nearCapacityCount = filteredCdcs.filter((cdc) => {
    const capacity = Number(cdc.max_capacity) || 0;
    const enrollment = Number(cdc.current_enrollment) || 0;
    return capacity > 0 && enrollment / capacity >= 0.8;
  }).length;

  const getCapacityBadge = (cdc) => {
    const capacity = Number(cdc.max_capacity) || 0;
    const enrollment = Number(cdc.current_enrollment) || 0;

    if (!capacity) {
      return {
        label: 'Capacity not set',
        className: 'bg-slate-100 text-slate-600',
      };
    }

    const utilization = enrollment / capacity;

    if (utilization >= 1) {
      return {
        label: 'Full',
        className: 'bg-rose-100 text-rose-700',
      };
    }

    if (utilization >= 0.8) {
      return {
        label: 'Near capacity',
        className: 'bg-amber-100 text-amber-700',
      };
    }

    return {
      label: 'Available',
      className: 'bg-emerald-100 text-emerald-700',
    };
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">CDC Directory</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">Lucena City child development centers</h1>
            <p className="mt-3 max-w-3xl text-slate-600">
              This page is now dedicated to viewing all registered CDCs across Lucena City. New centers should be added through the CDC Registration workflow so the directory stays clean, consistent, and easy to manage.
            </p>
          </div>

          <Link
            to="/admin/cdc-registration"
            className="inline-flex items-center justify-center rounded-2xl bg-[#0f4b94] px-5 py-3 font-semibold text-white transition hover:bg-[#0b3b76]"
          >
            Open CDC Registration
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Visible Centers</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '--' : filteredCdcs.length}</p>
            <p className="mt-2 text-sm text-slate-600">Centers matching the current search and filter.</p>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Total Enrollment</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '--' : totalEnrollment}</p>
            <p className="mt-2 text-sm text-slate-600">
              Total capacity in view: {loading ? '--' : totalCapacity}
            </p>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Near Capacity</p>
            <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? '--' : nearCapacityCount}</p>
            <p className="mt-2 text-sm text-slate-600">Centers at 80% capacity or higher.</p>
          </article>
        </div>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Directory View</p>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">Registered CDC list</h2>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by center or barangay"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-[#0f4b94] focus:bg-white"
            />
            <select
              value={selectedBarangay}
              onChange={(event) => setSelectedBarangay(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-[#0f4b94] focus:bg-white"
            >
              <option value="">All barangays</option>
              {barangays.map((barangay) => (
                <option key={barangay.id} value={barangay.id}>
                  {barangay.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full overflow-hidden rounded-2xl bg-white">
            <thead>
              <tr className="bg-[#0f4b94] text-white">
                <th className="px-4 py-3 text-left">Center</th>
                <th className="px-4 py-3 text-left">Barangay</th>
                <th className="px-4 py-3 text-left">Enrollment</th>
                <th className="px-4 py-3 text-left">Capacity Status</th>
                <th className="px-4 py-3 text-left">Location</th>
                <th className="px-4 py-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredCdcs.map((cdc) => {
                const badge = getCapacityBadge(cdc);

                return (
                  <tr key={cdc.id} className="odd:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{cdc.name}</p>
                      <p className="text-sm text-slate-500">{cdc.contact_person || 'Contact information not set'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{cdc.barangay_name}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {(Number(cdc.current_enrollment) || 0)} / {(Number(cdc.max_capacity) || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{cdc.address || 'Address not available'}</p>
                      <p className="text-sm text-slate-500">
                        {cdc.latitude ?? 'N/A'}, {cdc.longitude ?? 'N/A'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/admin/daycare-centers/${cdc.id}`}
                        className="inline-flex items-center rounded-xl bg-sky-50 px-3 py-2 text-sm font-semibold text-[#0f4b94] transition hover:bg-sky-100"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!loading && filteredCdcs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                    No CDCs matched the current filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default DaycareCentersPage;
