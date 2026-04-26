import React, { useEffect, useState } from 'react';
import RoleLayout from '../components/RoleLayout';
import api from '../api';
import ReportCardsPanel from '../components/ReportCardsPanel';

const defaultFormData = {
  cdcName: '',
  barangay: '',
  district: '',
  address: '',
  contactPerson: '',
  contactNo: '',
  totalChildren: '',
  infants: '',
  toddlers: '',
  preschoolers: '',
  totalCaregivers: '',
  totalVolunteers: '',
  enrollmentCapacity: '',
  operatingDays: '',
  hoursOpen: '',
  waterSource: '',
  toiletType: '',
  feedingProgram: '',
  accreditationStatus: '',
  lastAssessment: '',
  remarks: '',
};

function getCurrentQuarter() {
  return Math.floor(new Date().getMonth() / 3) + 1;
}

function CDCProfileForm() {
  const [formData, setFormData] = useState(defaultFormData);
  const [availableCdcs, setAvailableCdcs] = useState([]);
  const [selectedCdcId, setSelectedCdcId] = useState('');
  const [reports, setReports] = useState([]);
  const [activeReportId, setActiveReportId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [loadError, setLoadError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const [cdcRes, reportRes] = await Promise.all([
          api.get('/cdcs/'),
          api.get('/reports/'),
        ]);

        if (!isMounted) {
          return;
        }

        const selectedBarangayId = localStorage.getItem('selected_barangay_id');
        const allCdcs = Array.isArray(cdcRes.data) ? cdcRes.data : [];
        const filteredCdcs = selectedBarangayId
          ? allCdcs.filter((cdc) => String(cdc.barangay) === String(selectedBarangayId))
          : allCdcs;
        const nextReports = Array.isArray(reportRes.data)
          ? reportRes.data.filter((report) => report.report_type === 'form7')
          : [];

        setAvailableCdcs(filteredCdcs);
        setReports(nextReports);
        setActiveReportId(nextReports[0]?.id ?? null);

        if (filteredCdcs[0]) {
          const firstCdc = filteredCdcs[0];
          setSelectedCdcId(String(firstCdc.id));
          setFormData((current) => ({
            ...current,
            cdcName: firstCdc.name || '',
            barangay: firstCdc.barangay_name || '',
            contactPerson: current.contactPerson || firstCdc.contact_person || '',
            contactNo: current.contactNo || firstCdc.contact_number || '',
            totalChildren: current.totalChildren || String(firstCdc.current_enrollment ?? ''),
            enrollmentCapacity: current.enrollmentCapacity || String(firstCdc.max_capacity ?? ''),
            operatingDays: current.operatingDays || firstCdc.operating_days || '',
            hoursOpen: current.hoursOpen || firstCdc.operating_hours || '',
          }));
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.log(err);
        setLoadError('Failed to load assigned CDCs or Form 7 history.');
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  const refreshReportHistory = async () => {
    const response = await api.get('/reports/');
    const nextReports = Array.isArray(response.data)
      ? response.data.filter((report) => report.report_type === 'form7')
      : [];

    setReports(nextReports);
    setActiveReportId(nextReports[0]?.id ?? null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCdcChange = (e) => {
    const nextId = e.target.value;
    const selectedCdc = availableCdcs.find((cdc) => String(cdc.id) === String(nextId));

    setSelectedCdcId(nextId);
    setFormData((prev) => ({
      ...prev,
      cdcName: selectedCdc?.name || '',
      barangay: selectedCdc?.barangay_name || '',
      contactPerson: prev.contactPerson || selectedCdc?.contact_person || '',
      contactNo: prev.contactNo || selectedCdc?.contact_number || '',
      totalChildren: prev.totalChildren || String(selectedCdc?.current_enrollment ?? ''),
      enrollmentCapacity: prev.enrollmentCapacity || String(selectedCdc?.max_capacity ?? ''),
      operatingDays: prev.operatingDays || selectedCdc?.operating_days || '',
      hoursOpen: prev.hoursOpen || selectedCdc?.operating_hours || '',
    }));
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files?.[0] || null);
  };

  const resetForm = () => {
    const selectedCdc = availableCdcs.find((cdc) => String(cdc.id) === String(selectedCdcId));
    setFormData({
      ...defaultFormData,
      cdcName: selectedCdc?.name || '',
      barangay: selectedCdc?.barangay_name || '',
      contactPerson: selectedCdc?.contact_person || '',
      contactNo: selectedCdc?.contact_number || '',
      totalChildren: String(selectedCdc?.current_enrollment ?? ''),
      enrollmentCapacity: String(selectedCdc?.max_capacity ?? ''),
      operatingDays: selectedCdc?.operating_days || '',
      hoursOpen: selectedCdc?.operating_hours || '',
    });
    setSelectedFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedCdcId) {
      alert('Please select the CDC for this submission.');
      return;
    }

    const selectedCdc = availableCdcs.find((cdc) => String(cdc.id) === String(selectedCdcId));

    setSaving(true);
    setStatusMessage('');

    try {
      const payload = new FormData();
      payload.append('cdc', String(Number(selectedCdcId)));
      payload.append('report_type', 'form7');
      payload.append('title', `Form 7 - ${selectedCdc?.name || formData.cdcName || 'CDC Profile'}`);
      payload.append('summary', `${selectedCdc?.name || formData.cdcName || 'CDC'} profile was submitted for ${selectedCdc?.barangay_name || formData.barangay || 'the assigned barangay'}.`);
      payload.append('quarter', String(getCurrentQuarter()));
      payload.append('year', String(new Date().getFullYear()));
      payload.append('is_complete', 'true');
      payload.append('is_on_time', 'true');
      payload.append('payload', JSON.stringify(formData));
      if (selectedFile) {
        payload.append('attachment', selectedFile);
      }

      await api.post('/reports/', payload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      await refreshReportHistory();
      setStatusMessage('Form 7 submitted successfully to CSWDO.');
    } catch (err) {
      console.log(err.response?.data || err);
      setStatusMessage('Failed to submit Form 7. Please check your assigned CDC and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <RoleLayout role="cdw">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="border-b-4 border-blue-600 pb-4 mb-6">
            <h1 className="text-3xl font-bold text-center text-gray-800">FORM 7</h1>
            <h2 className="text-2xl font-semibold text-center text-gray-700">CHILD DEVELOPMENT CENTER PROFILE</h2>
            <p className="text-center text-gray-600 text-sm mt-2">To be submitted to CSWDO for monitoring and accreditation</p>
          </div>

          <div className="mb-6 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Assigned CDC for this profile</label>
              <select
                value={selectedCdcId}
                onChange={handleCdcChange}
                className="w-full rounded-lg border border-blue-200 bg-white px-4 py-3 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select CDC</option>
                {availableCdcs.map((cdc) => (
                  <option key={cdc.id} value={cdc.id}>
                    {cdc.name} - {cdc.barangay_name}
                  </option>
                ))}
              </select>
              <p className="mt-3 text-xs text-slate-600">This submission will be recorded in your report history and in the CSWDO reports page.</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Reporting Period</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">Q{getCurrentQuarter()} {new Date().getFullYear()}</p>
              <p className="mt-2 text-sm text-slate-600">Previous Form 7 submissions are listed below as clickable history cards.</p>
            </div>
          </div>

          {loadError ? (
            <div className="mb-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {loadError}
            </div>
          ) : null}

          {statusMessage ? (
            <div className={`mb-6 rounded-lg px-4 py-3 text-sm ${statusMessage.includes('successfully') ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'border border-rose-200 bg-rose-50 text-rose-700'}`}>
              {statusMessage}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-8">
            <section className="border border-gray-200 rounded-lg p-6 bg-slate-50">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Attached Report File</h3>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Form 7 file</label>
              <input
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3"
              />
              <p className="mt-2 text-xs text-slate-500">
                Accepted files: PDF, DOC, DOCX, JPG, JPEG, PNG.
              </p>
              {selectedFile ? (
                <p className="mt-3 text-sm font-medium text-slate-700">Selected file: {selectedFile.name}</p>
              ) : null}
            </section>

            <section className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">I. CDC Information</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">CDC Name</label>
                  <input
                    type="text"
                    name="cdcName"
                    value={formData.cdcName}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Barangay</label>
                  <input
                    type="text"
                    name="barangay"
                    value={formData.barangay}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">District/Zone</label>
                  <input
                    type="text"
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Full Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </section>

            <section className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">II. Contact and Management</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Contact Person</label>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Contact Number</label>
                  <input
                    type="text"
                    name="contactNo"
                    value={formData.contactNo}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </section>

            <section className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">III. Enrollment and Capacity</h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Total Children Enrolled</label>
                  <input
                    type="number"
                    name="totalChildren"
                    value={formData.totalChildren}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Infants</label>
                  <input
                    type="number"
                    name="infants"
                    value={formData.infants}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Toddlers</label>
                  <input
                    type="number"
                    name="toddlers"
                    value={formData.toddlers}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-3 mt-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Preschoolers</label>
                  <input
                    type="number"
                    name="preschoolers"
                    value={formData.preschoolers}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Total Caregivers</label>
                  <input
                    type="number"
                    name="totalCaregivers"
                    value={formData.totalCaregivers}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Total Volunteers</label>
                  <input
                    type="number"
                    name="totalVolunteers"
                    value={formData.totalVolunteers}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </section>

            <section className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">IV. Facility Details</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Enrollment Capacity</label>
                  <input
                    type="number"
                    name="enrollmentCapacity"
                    value={formData.enrollmentCapacity}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Operating Days</label>
                  <input
                    type="text"
                    name="operatingDays"
                    value={formData.operatingDays}
                    onChange={handleChange}
                    placeholder="e.g. Monday to Friday"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Hours Open</label>
                  <input
                    type="text"
                    name="hoursOpen"
                    value={formData.hoursOpen}
                    onChange={handleChange}
                    placeholder="e.g. 8:00 AM - 5:00 PM"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Water Source</label>
                  <input
                    type="text"
                    name="waterSource"
                    value={formData.waterSource}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Toilet Type</label>
                  <input
                    type="text"
                    name="toiletType"
                    value={formData.toiletType}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Feeding Program</label>
                  <input
                    type="text"
                    name="feedingProgram"
                    value={formData.feedingProgram}
                    onChange={handleChange}
                    placeholder="e.g. Breakfast, Lunch"
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
            </section>

            <section className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">V. Accreditation & Notes</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Accreditation Status</label>
                  <select
                    name="accreditationStatus"
                    value={formData.accreditationStatus}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="">Select...</option>
                    <option value="accredited">Accredited</option>
                    <option value="pending">Pending</option>
                    <option value="not-accredited">Not Accredited</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Last Assessment Date</label>
                  <input
                    type="date"
                    name="lastAssessment"
                    value={formData.lastAssessment}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <div className="mt-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Remarks</label>
                <textarea
                  name="remarks"
                  value={formData.remarks}
                  onChange={handleChange}
                  rows="4"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </section>

            <div className="flex flex-col gap-4 sm:flex-row justify-center mt-4">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                {saving ? 'Submitting...' : 'Submit Form 7'}
              </button>
              <button
                type="reset"
                onClick={resetForm}
                className="w-full sm:w-auto px-8 py-3 bg-gray-400 text-white rounded-lg font-semibold hover:bg-gray-500 transition"
              >
                Clear Form
              </button>
            </div>
          </form>
        </div>

        <ReportCardsPanel
          title="My Submitted Files"
          description="Open any submitted Form 7 card to review your CDC profile submission history."
          reports={reports}
          activeReportId={activeReportId}
          onSelect={setActiveReportId}
          emptyMessage="You have not submitted any Form 7 files yet."
          countLabel="files"
        />
      </div>
    </RoleLayout>
  );
}

export default CDCProfileForm;
