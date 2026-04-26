import React, { useEffect, useState } from 'react';
import api from '../api';

function SNPPage() {
  const [snpPrograms, setSnpPrograms] = useState([]);
  const [historyPrograms, setHistoryPrograms] = useState([]);
  const [barangays, setBarangays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archivingId, setArchivingId] = useState(null);
  const [error, setError] = useState(null);
  const [selectedBarangayGap, setSelectedBarangayGap] = useState(null);

  const barangayOptions = Array.isArray(barangays)
    ? barangays
    : Array.isArray(barangays?.results)
    ? barangays.results
    : [];
  const [formData, setFormData] = useState({
    barangay: '',
    total_children: '',
    target_children: 10,
    sessions_per_week: 2,
    hours_per_session: 2,
    orientation_date: '',
    participants_identified: 0,
    volunteers_involved: 0,
    parent_orientation_count: 0,
    estimated_unenrolled_children: '',
    certificate_issued: false,
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const fetchBarangayPreview = async () => {
      if (!formData.barangay) {
        setSelectedBarangayGap(null);
        return;
      }

      // First, check if there's an existing SNP program
      const selectedProgram = snpPrograms.find((program) => String(program.barangay) === String(formData.barangay));
      if (selectedProgram) {
        setSelectedBarangayGap(selectedProgram);
        return;
      }

      // If no SNP exists, fetch planning recommendation data from integration
      try {
        const response = await api.get('/integration/snp-recommendations/by_barangay/', {
          params: { barangay_id: formData.barangay }
        });
        const planningData = response.data;
        
        // Transform planning recommendation data to match SNP preview format
        const previewData = {
          barangay: formData.barangay,
          barangay_population: planningData.population_2_4 || 0,
          current_enrollment: planningData.current_enrollment_2_4 || 0,
          public_cdc_gap_basis: planningData.gap_2_4 || 0,
          planning_note: "This is planning basis data derived from CDC enrollment and population statistics. Create an SNP program once you're ready to implement.",
          status: 'Planning',
          is_planning_basis: true // Flag to indicate this is derived data, not an actual SNP record
        };
        
        setSelectedBarangayGap(previewData);
      } catch (error) {
        // If planning recommendation doesn't exist, try to fetch from gap analysis
        try {
          const gapRes = await api.get('/integration/gap-analysis/', {
            params: { barangay_id: formData.barangay }
          });
          const gapData = gapRes.data[0] || gapRes.data;
          
          const barangayRes = await api.get(`/barangays/${formData.barangay}/`);
          const barangayPopulation = barangayRes.data.population_children_2_4 || 0;
          
          // Calculate enrollment from CDC data
          let cdcEnrollment = 0;
          if (gapData.current_enrollment_2_4) {
            cdcEnrollment = gapData.current_enrollment_2_4;
          } else if (gapData.total_enrolled_0_5) {
            cdcEnrollment = gapData.total_enrolled_0_5;
          }
          
          const previewData = {
            barangay: formData.barangay,
            barangay_population: barangayPopulation,
            current_enrollment: cdcEnrollment,
            public_cdc_gap_basis: (barangayPopulation - cdcEnrollment) || 0,
            planning_note: "This is planning basis data derived from CDC enrollment and population statistics. Create an SNP program once you're ready to implement.",
            status: 'Planning',
            is_planning_basis: true
          };
          
          setSelectedBarangayGap(previewData);
        } catch (err) {
          // If no data found, show null (no preview)
          console.log('No planning data available for barangay', err);
          setSelectedBarangayGap(null);
        }
      }
    };

    fetchBarangayPreview();
  }, [formData.barangay, snpPrograms]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [snpRes, historyRes, barangayRes] = await Promise.all([
        api.get('/snps/'),
        api.get('/snps/history/'),
        api.get('/barangays/'),
      ]);
      setSnpPrograms(snpRes.data);
      setHistoryPrograms(historyRes.data || []);
      setBarangays(barangayRes.data || []);
    } catch (err) {
      console.error(err);
      setError('Unable to load SNP data.');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (id) => {
    const confirmed = window.confirm('Mark this SNP program as completed/canceled and move it to history?');
    if (!confirmed) return;

    setArchivingId(id);
    setError(null);

    try {
      await api.delete(`/snps/${id}/`);
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to archive SNP program.');
    } finally {
      setArchivingId(null);
    }
  };

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        ...formData,
        barangay: Number(formData.barangay),
        total_children: Number(formData.total_children),
        target_children: Number(formData.target_children),
        sessions_per_week: Number(formData.sessions_per_week),
        hours_per_session: Number(formData.hours_per_session),
        participants_identified: Number(formData.participants_identified),
        volunteers_involved: Number(formData.volunteers_involved),
        parent_orientation_count: Number(formData.parent_orientation_count),
        estimated_unenrolled_children: formData.estimated_unenrolled_children ? Number(formData.estimated_unenrolled_children) : null,
      };
      await api.post('/snps/', payload);
      setFormData({
        barangay: '',
        total_children: '',
        target_children: 10,
        sessions_per_week: 2,
        hours_per_session: 2,
        orientation_date: '',
        participants_identified: 0,
        volunteers_involved: 0,
        parent_orientation_count: 0,
        estimated_unenrolled_children: '',
        certificate_issued: false,
        notes: '',
      });
      fetchData();
    } catch (err) {
      console.error(err);
      setError('Failed to save SNP program.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 p-6">
      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <p className="text-sm uppercase tracking-[0.24em] text-[#0f4b94]">Supervised Neighborhood Play</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">SNP Program Management</h1>
        <p className="mt-3 text-slate-600">
          The SNP program helps identify and serve children who are not able to attend daycare due to distance, cost, age, or transportation challenges.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <h2 className="text-2xl font-semibold text-[#0f4b94]">Program Overview</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
            <li>10-15 children per barangay</li>
            <li>Twice a week</li>
            <li>2 hours per session</li>
            <li>Includes orientation for parents, child weighing, and parent interviews</li>
            <li>Participants are identified by BHAs, CDWs, and volunteers</li>
            <li>Children receive a certificate after completion</li>
          </ul>
        </div>
        <div className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
          <h2 className="text-2xl font-semibold text-[#0f4b94]">Why SNP Exists</h2>
          <p className="mt-4 text-sm text-slate-700">
            The SNP program serves children who cannot attend daycare because of long travel distance, transport issues, financial constraints, or because they are too young.
          </p>
        </div>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-[#0f4b94]">Manage SNP Programs</h2>
            <p className="mt-2 text-sm text-slate-500">Create or update SNP program details for each barangay.</p>
          </div>
        </div>

        {selectedBarangayGap ? (
          <div className="mt-6 rounded-[22px] border border-sky-100 bg-sky-50 p-5">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">Selected Barangay Planning Basis</p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Population Ages 2-4</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{selectedBarangayGap.barangay_population || 0}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Public CDC Enrollment</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{selectedBarangayGap.current_enrollment || 0}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Public CDC Gap Basis</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{selectedBarangayGap.public_cdc_gap_basis || 0}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              {selectedBarangayGap.planning_note}
            </p>
          </div>
        ) : null}

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <form onSubmit={handleSubmit} className="mt-6 grid gap-6">
          <div className="grid gap-4 lg:grid-cols-2">
            <label className="block text-sm text-slate-700">
              Barangay
              <select
                name="barangay"
                value={formData.barangay}
                onChange={handleChange}
                required
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              >
                <option value="" disabled={loading}>{loading ? 'Loading barangays...' : 'Choose barangay'}</option>
                {barangayOptions.map((barangay) => (
                  <option key={barangay.id} value={barangay.id}>{barangay.name}</option>
                ))}
              </select>
              {barangayOptions.length === 0 && !loading && (
                <p className="mt-2 text-xs text-slate-500">No barangays are available. Please add barangays first.</p>
              )}
            </label>
            <label className="block text-sm text-slate-700">
              Total Children Served
              <input
                type="number"
                name="total_children"
                value={formData.total_children}
                onChange={handleChange}
                min="0"
                required
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <label className="block text-sm text-slate-700">
              Target Children
              <input
                type="number"
                name="target_children"
                value={formData.target_children}
                onChange={handleChange}
                min="1"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="block text-sm text-slate-700">
              Sessions per Week
              <input
                type="number"
                name="sessions_per_week"
                value={formData.sessions_per_week}
                onChange={handleChange}
                min="1"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="block text-sm text-slate-700">
              Hours per Session
              <input
                type="number"
                name="hours_per_session"
                value={formData.hours_per_session}
                onChange={handleChange}
                min="1"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <label className="block text-sm text-slate-700">
              Orientation Date
              <input
                type="date"
                name="orientation_date"
                value={formData.orientation_date}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="block text-sm text-slate-700">
              Participants Identified
              <input
                type="number"
                name="participants_identified"
                value={formData.participants_identified}
                onChange={handleChange}
                min="0"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="block text-sm text-slate-700">
              Volunteers Involved
              <input
                type="number"
                name="volunteers_involved"
                value={formData.volunteers_involved}
                onChange={handleChange}
                min="0"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <label className="block text-sm text-slate-700">
              Parent Orientations
              <input
                type="number"
                name="parent_orientation_count"
                value={formData.parent_orientation_count}
                onChange={handleChange}
                min="0"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="block text-sm text-slate-700">
              Estimated Unenrolled
              <input
                type="number"
                name="estimated_unenrolled_children"
                value={formData.estimated_unenrolled_children}
                onChange={handleChange}
                min="0"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                name="certificate_issued"
                checked={formData.certificate_issued}
                onChange={handleChange}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              Certificate Issued
            </label>
          </div>

          <label className="block text-sm text-slate-700">
            Notes
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows="4"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center rounded-full bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save SNP Program'}
          </button>
        </form>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="text-2xl font-semibold text-[#0f4b94]">Existing SNP Programs</h2>
        <p className="mt-2 text-sm text-slate-500">Review SNP setup alongside the 2-4 population, public CDC enrollment, and the public CDC gap basis used for planning.</p>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-[#0f4b94] text-white">
              <tr>
                <th className="px-4 py-3">Barangay</th>
                <th className="px-4 py-3">Population 2-4</th>
                <th className="px-4 py-3">Public CDC Enrolled</th>
                <th className="px-4 py-3">Gap Basis</th>
                <th className="px-4 py-3">Children</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Identified</th>
                <th className="px-4 py-3">Volunteers</th>
                <th className="px-4 py-3">Planning Note</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {snpPrograms.map((program) => (
                <tr key={program.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-700">{program.barangay_name}</td>
                  <td className="px-4 py-3">{program.barangay_population || 0}</td>
                  <td className="px-4 py-3">{program.current_enrollment || 0}</td>
                  <td className="px-4 py-3 font-semibold text-[#0f4b94]">{program.public_cdc_gap_basis || 0}</td>
                  <td className="px-4 py-3">{program.total_children} / {program.target_children}</td>
                  <td className="px-4 py-3">{program.sessions_per_week}/week</td>
                  <td className="px-4 py-3">{program.hours_per_session} hrs</td>
                  <td className="px-4 py-3">{program.participants_identified}</td>
                  <td className="px-4 py-3">{program.volunteers_involved}</td>
                  <td className="px-4 py-3 text-slate-600">{program.planning_note}</td>
                  <td className="px-4 py-3">{program.certificate_issued ? 'Certificate Ready' : 'Ongoing'}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleArchive(program.id)}
                      disabled={archivingId === program.id}
                      className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {archivingId === program.id ? 'Archiving...' : 'Archive'}
                    </button>
                  </td>
                </tr>
              ))}
              {snpPrograms.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan="12">No SNP programs found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[26px] border border-white/80 bg-white/90 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.45)]">
        <h2 className="text-2xl font-semibold text-[#0f4b94]">Archived SNP History</h2>
        <p className="mt-2 text-sm text-slate-500">Review completed or canceled SNP programs for reference.</p>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-4 py-3">Barangay</th>
                <th className="px-4 py-3">Population 2-4</th>
                <th className="px-4 py-3">Public CDC Enrolled</th>
                <th className="px-4 py-3">Gap Basis</th>
                <th className="px-4 py-3">Children</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Identified</th>
                <th className="px-4 py-3">Volunteers</th>
                <th className="px-4 py-3">Planning Note</th>
                <th className="px-4 py-3">Archived</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {historyPrograms.map((program) => (
                <tr key={program.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-700">{program.barangay_name}</td>
                  <td className="px-4 py-3">{program.barangay_population || 0}</td>
                  <td className="px-4 py-3">{program.current_enrollment || 0}</td>
                  <td className="px-4 py-3 font-semibold text-[#0f4b94]">{program.public_cdc_gap_basis || 0}</td>
                  <td className="px-4 py-3">{program.total_children} / {program.target_children}</td>
                  <td className="px-4 py-3">{program.sessions_per_week}/week</td>
                  <td className="px-4 py-3">{program.hours_per_session} hrs</td>
                  <td className="px-4 py-3">{program.participants_identified}</td>
                  <td className="px-4 py-3">{program.volunteers_involved}</td>
                  <td className="px-4 py-3 text-slate-600">{program.planning_note}</td>
                  <td className="px-4 py-3">{program.deleted_at ? new Date(program.deleted_at).toLocaleDateString() : 'Unknown'}</td>
                </tr>
              ))}
              {historyPrograms.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan="11">No archived SNP records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default SNPPage;
