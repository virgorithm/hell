import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

function AccreditationPage() {
  const [cdcs, setCdcs] = useState([]);
  const [selectedCDC, setSelectedCDC] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [filter, setFilter] = useState('all'); // all, pending, expired
  const role = typeof window !== 'undefined' ? localStorage.getItem('role') : null;
  const isCDW = role === 'cdw';
  const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : 'Not set');

  const fetchCDCs = useCallback(async () => {
    try {
      setLoading(true);
      let url = '/cdcs/';
      if (filter === 'pending') {
        url = '/cdcs/pending_accreditation/';
      } else if (filter === 'expired') {
        url = '/cdcs/expired_licenses/';
      }

      if (isCDW) {
        url += url.includes('?') ? '&' : '?';
        url += 'assigned_to_me=true';
      }

      const response = await api.get(url);
      setCdcs(response.data);
    } catch (error) {
      console.error('Failed to fetch CDCs:', error);
    } finally {
      setLoading(false);
    }
  }, [filter, isCDW]);

  useEffect(() => {
    fetchCDCs();
  }, [fetchCDCs]);

  const handleAccredit = async (cdcId, status, licenseData = {}) => {
    try {
      setActionLoading(true);
      const data = {
        status,
        ...licenseData
      };

      await api.post(`/cdcs/${cdcId}/accredit/`, data);
      await fetchCDCs(); // Refresh the list
      setSelectedCDC(null);
      alert(`CDC ${status === 'accredited' ? 'accredited' : 'rejected'} successfully`);
    } catch (error) {
      console.error('Failed to accredit CDC:', error);
      alert('Failed to process accreditation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestAccreditation = async (cdcId, notes) => {
    try {
      setActionLoading(true);
      await api.post(`/cdcs/${cdcId}/request_accreditation/`, { notes });
      await fetchCDCs();
      alert('Accreditation request submitted successfully');
    } catch (error) {
      console.error('Failed to request accreditation:', error);
      alert('Failed to submit accreditation request');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'under_review': 'bg-blue-100 text-blue-800',
      'accredited': 'bg-green-100 text-green-800',
      'rejected': 'bg-red-100 text-red-800',
      'expired': 'bg-red-100 text-red-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status) => {
    const texts = {
      'pending': 'Pending',
      'under_review': 'Under Review',
      'accredited': 'Accredited',
      'rejected': 'Rejected',
      'expired': 'License Expired'
    };
    return texts[status] || status;
  };

  const getGrantLabel = (cdc) => {
    if (cdc.accreditation_status === 'accredited' && cdc.is_license_valid) {
      return 'Power to Operate Active';
    }
    if (cdc.accreditation_status === 'expired' || !cdc.is_license_valid) {
      return 'Grant Expired';
    }
    if (cdc.accreditation_status === 'under_review') {
      return 'Under CSWDO Review';
    }
    return 'Awaiting Accreditation';
  };

  const getGrantBadgeClass = (cdc) => {
    if (cdc.accreditation_status === 'accredited' && cdc.is_license_valid) {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (cdc.accreditation_status === 'expired' || !cdc.is_license_valid) {
      return 'bg-red-100 text-red-700';
    }
    if (cdc.accreditation_status === 'under_review') {
      return 'bg-blue-100 text-blue-800';
    }
    return 'bg-yellow-100 text-yellow-800';
  };

  const getRenewalDays = (cdc) => {
    if (!cdc.license_expiry_date) return null;
    const expiry = new Date(cdc.license_expiry_date);
    const today = new Date();
    const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const isRenewalSoon = (cdc) => {
    if (!cdc.license_expiry_date) return false;
    const expiry = new Date(cdc.license_expiry_date);
    const today = new Date();
    const diffDays = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays >= 0;
  };

  const stats = useMemo(() => {
    const total = cdcs.length;
    const active = cdcs.filter((cdc) => cdc.accreditation_status === 'accredited' && cdc.is_license_valid).length;
    const pending = cdcs.filter((cdc) => cdc.accreditation_status === 'pending').length;
    const review = cdcs.filter((cdc) => cdc.accreditation_status === 'under_review').length;
    const expired = cdcs.filter((cdc) => cdc.accreditation_status === 'expired').length;
    const evidenceReady = cdcs.filter((cdc) => (cdc.compliance_snapshot?.readiness_score || 0) >= 75).length;
    return { total, active, pending, review, expired, renewalSoon: cdcs.filter(isRenewalSoon).length, evidenceReady };
  }, [cdcs]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">CDC Accreditation Dashboard</h1>
            <p className="text-gray-600 max-w-2xl">
              {isCDW
                ? 'See your assigned CDCs, check whether their grant to operate is still valid, and submit accreditation requests when needed.'
                : 'Review every CDC accreditation card, approve renewals, and keep the CSWDO operating permit status up to date.'}
            </p>
          </div>
          <div className="rounded-3xl bg-sky-50 border border-sky-100 px-6 py-4 shadow-sm">
            <p className="text-sm uppercase tracking-[0.3em] text-sky-600 font-semibold">View Mode</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">{isCDW ? 'CDW Assigned CDCs' : 'Admin Accreditation Control'}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5 mb-8">
        <div className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total CDCs</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Active Grants</p>
          <p className="mt-3 text-3xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Pending / Review</p>
          <p className="mt-3 text-3xl font-bold text-amber-700">{stats.pending + stats.review}</p>
        </div>
        <div className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Expired Grants</p>
          <p className="mt-3 text-3xl font-bold text-red-600">{stats.expired}</p>
        </div>
        <div className="rounded-3xl bg-white border border-gray-200 p-5 shadow-sm">
          <p className="text-sm text-gray-500">Core Evidence Ready</p>
          <p className="mt-3 text-3xl font-bold text-sky-700">{stats.evidenceReady}</p>
          <p className="mt-2 text-sm text-slate-500">Centers with authority, permit, evaluation, and supervisory evidence already tracked.</p>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="mb-6 flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-lg ${filter === 'all' ? 'bg-sky-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          All CDCs
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`px-4 py-2 rounded-lg ${filter === 'pending' ? 'bg-sky-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Pending Accreditation
        </button>
        <button
          onClick={() => setFilter('expired')}
          className={`px-4 py-2 rounded-lg ${filter === 'expired' ? 'bg-sky-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          Expired Licenses
        </button>
      </div>

      {/* CDC List */}
      <div className="grid gap-4">
        {!cdcs.length && (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-700">
            <p className="text-xl font-semibold text-slate-900">No assigned CDCs found</p>
            <p className="mt-3 text-sm leading-6">
              You currently have no CDCs assigned for accreditation review. If this looks incorrect, ask CSWDO to assign your centers or check your center assignment in the admin panel.
            </p>
          </div>
        )}
        {cdcs.map((cdc) => (
          <div key={cdc.id} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{cdc.name}</h3>
                <p className="text-gray-600">{cdc.barangay_name} Barangay</p>
                <p className="text-sm text-gray-500">Capacity: {cdc.current_enrollment}/{cdc.max_capacity}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(cdc.accreditation_status)}`}>
                {getStatusText(cdc.accreditation_status)}
              </span>
            </div>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${getGrantBadgeClass(cdc)}`}>
                {getGrantLabel(cdc)}
              </span>
              {isRenewalSoon(cdc) && cdc.is_license_valid && (
                <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
                  Renewal due in {getRenewalDays(cdc)} days
                </span>
              )}
            </div>

            {/* Accreditation Details */}
            {cdc.license_number && (
              <div className="mb-4 p-3 bg-gray-50 rounded">
                <p className="text-sm"><strong>License Number:</strong> {cdc.license_number}</p>
                <p className="text-sm"><strong>Expiry Date:</strong> {cdc.license_expiry_date}</p>
                <p className="text-sm"><strong>License Valid:</strong>
                  <span className={cdc.is_license_valid ? 'text-green-600' : 'text-red-600'}>
                    {cdc.is_license_valid ? ' Yes' : ' No'}
                  </span>
                </p>
                {cdc.accreditation_date && (
                  <p className="text-sm"><strong>Accredited On:</strong> {cdc.accreditation_date}</p>
                )}
                {cdc.accredited_by_name && (
                  <p className="text-sm"><strong>Accredited By:</strong> {cdc.accredited_by_name}</p>
                )}
              </div>
            )}

            <div className="mb-4 grid gap-3 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Latest Permit</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {cdc.latest_permit_record ? cdc.latest_permit_record.status.replaceAll('_', ' ') : 'No permit record'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {cdc.latest_permit_record
                    ? `Application ${formatDate(cdc.latest_permit_record.application_date)}`
                    : 'No permit workflow entry has been recorded yet.'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Latest Annual Evaluation</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {cdc.latest_annual_evaluation?.school_year || 'No annual evaluation'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {cdc.latest_annual_evaluation
                    ? `${formatDate(cdc.latest_annual_evaluation.evaluation_date)} | ${cdc.latest_annual_evaluation.readiness_status.replaceAll('_', ' ')}`
                    : 'Internal evaluation evidence is still missing.'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Latest Supervisory Visit</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {cdc.latest_supervisory_visit ? formatDate(cdc.latest_supervisory_visit.visit_date) : 'No visit logged'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {cdc.latest_supervisory_visit
                    ? cdc.latest_supervisory_visit.status.replaceAll('_', ' ')
                    : 'Supervisory feedback is still missing for this center.'}
                </p>
              </div>
            </div>

            {/* Accreditation Notes */}
            {cdc.accreditation_notes && (
              <div className="mb-4 p-3 bg-blue-50 rounded">
                <p className="text-sm"><strong>Notes:</strong> {cdc.accreditation_notes}</p>
              </div>
            )}

            <div className="mb-4 rounded-3xl border border-sky-100 bg-sky-50 p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-sky-700 font-semibold">Compliance Snapshot</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {Number(cdc.compliance_snapshot?.readiness_score || 0).toFixed(0)}% core readiness
                  </p>
                </div>
                <div className="text-sm text-slate-700">
                  Authority docs: {cdc.authority_documents_count || 0} | Permit records: {cdc.permit_records_count || 0}
                </div>
              </div>
              {cdc.compliance_snapshot?.missing_items?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {cdc.compliance_snapshot.missing_items.map((item) => (
                    <span key={item} className="rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-sky-900">
                      Missing: {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-sky-900">This CDC already has the core records needed for permit review tracked in the system.</p>
              )}
            </div>

            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Assigned CDW</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{cdc.assigned_cdw_name || 'Not assigned'}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Grant Status</p>
                <p className="mt-2 text-sm font-semibold text-slate-900">{getGrantLabel(cdc)}</p>
              </div>
            </div>

            {isCDW && (
              <div className="mb-4 rounded-3xl border border-sky-100 bg-sky-50 p-4 text-sm text-slate-700">
                {cdc.accreditation_status === 'accredited' && cdc.is_license_valid && (
                  <p>Your center has the power to operate until {cdc.license_expiry_date}. Keep this active by requesting renewal before expiry.</p>
                )}
                {(cdc.accreditation_status === 'expired' || !cdc.is_license_valid) && (
                  <p>Your grant to operate has expired. Request accreditation now to restore your power to operate.</p>
                )}
                {cdc.accreditation_status === 'pending' && (
                  <p>This center still needs accreditation. Send a renewal request so CSWDO can review it.</p>
                )}
                {cdc.accreditation_status === 'under_review' && (
                  <p>This center is already under review by CSWDO. You’ll be notified when accreditation is finalized.</p>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              {!isCDW && (
                <Link
                  to={`/admin/daycare-centers/${cdc.id}`}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                >
                  Open CDC Detail
                </Link>
              )}
              {isCDW && ['pending', 'expired'].includes(cdc.accreditation_status) && (
                <button
                  onClick={() => handleRequestAccreditation(cdc.id, 'Requesting accreditation renewal')}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  Request Accreditation
                </button>
              )}

              {!isCDW && ['pending', 'under_review', 'expired', 'rejected'].includes(cdc.accreditation_status) && (
                <>
                  <button
                    onClick={() => setSelectedCDC(cdc)}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                  >
                    Accredit CDC
                  </button>
                  <button
                    onClick={() => handleAccredit(cdc.id, 'rejected', { notes: 'Accreditation rejected' })}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </>
              )}

              {isCDW && cdc.accreditation_status === 'under_review' && (
                <span className="inline-flex items-center rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-800">
                  Under review by CSWDO
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Accreditation Modal */}
      {selectedCDC && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Accredit {selectedCDC.name}</h2>

            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const licenseData = {
                license_number: formData.get('license_number'),
                license_expiry_date: formData.get('license_expiry_date'),
                notes: formData.get('notes')
              };
              handleAccredit(selectedCDC.id, 'accredited', licenseData);
            }}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Number
                </label>
                <input
                  type="text"
                  name="license_number"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Expiry Date
                </label>
                <input
                  type="date"
                  name="license_expiry_date"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  name="notes"
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-sky-500"
                ></textarea>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Accredit'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCDC(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AccreditationPage;
