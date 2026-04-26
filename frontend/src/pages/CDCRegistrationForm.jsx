import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api';

const initialFormData = {
  name: '',
  barangay_id: '',
  address: '',
  contact_person: '',
  contact_number: '',
  email: '',
  latitude: '',
  longitude: '',
  max_capacity: '',
  current_enrollment: 0,
  operating_days: '',
  operating_hours: '',
  has_water_supply: false,
  has_sanitation: false,
  has_electricity: false,
  building_type: '',
  total_area: '',
  offers_infant_care: false,
  offers_toddler_care: false,
  offers_preschool: false,
  has_feeding_program: false,
  has_health_services: false,
  total_staff: '',
  qualified_caregivers: '',
  volunteers: '',
  establishment_date: '',
  registration_purpose: '',
  special_notes: '',
};

function CDCRegistrationForm() {
  const { cdcId } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(cdcId);

  const [formData, setFormData] = useState(initialFormData);
  const [barangays, setBarangays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(isEditMode);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchBarangays();
  }, []);

  useEffect(() => {
    if (!isEditMode) {
      setPageLoading(false);
      return;
    }

    const fetchCdc = async () => {
      try {
        setPageLoading(true);
        const response = await api.get(`/cdcs/${cdcId}/`);
        const cdc = response.data;
        setFormData({
          name: cdc.name || '',
          barangay_id: String(cdc.barangay || ''),
          address: cdc.address || '',
          contact_person: cdc.contact_person || '',
          contact_number: cdc.contact_number || '',
          email: cdc.email || '',
          latitude: cdc.latitude ?? '',
          longitude: cdc.longitude ?? '',
          max_capacity: cdc.max_capacity ?? '',
          current_enrollment: cdc.current_enrollment ?? 0,
          operating_days: cdc.operating_days || '',
          operating_hours: cdc.operating_hours || '',
          has_water_supply: Boolean(cdc.has_water_supply),
          has_sanitation: Boolean(cdc.has_sanitation),
          has_electricity: Boolean(cdc.has_electricity),
          building_type: cdc.building_type || '',
          total_area: cdc.total_area ?? '',
          offers_infant_care: Boolean(cdc.offers_infant_care),
          offers_toddler_care: Boolean(cdc.offers_toddler_care),
          offers_preschool: Boolean(cdc.offers_preschool),
          has_feeding_program: Boolean(cdc.has_feeding_program),
          has_health_services: Boolean(cdc.has_health_services),
          total_staff: cdc.total_staff ?? '',
          qualified_caregivers: cdc.qualified_caregivers ?? '',
          volunteers: cdc.volunteers ?? '',
          establishment_date: cdc.establishment_date || '',
          registration_purpose: cdc.registration_purpose || '',
          special_notes: cdc.special_notes || '',
        });
      } catch (error) {
        console.error('Failed to load CDC details:', error);
        alert('Failed to load CDC details for editing.');
        navigate('/admin/daycare-centers');
      } finally {
        setPageLoading(false);
      }
    };

    fetchCdc();
  }, [cdcId, isEditMode, navigate]);

  const fetchBarangays = async () => {
    try {
      const response = await api.get('/barangays/');
      setBarangays(response.data);
    } catch (error) {
      console.error('Failed to fetch barangays:', error);
    }
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'CDC name is required';
    if (!formData.barangay_id) newErrors.barangay_id = 'Barangay is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.contact_person.trim()) newErrors.contact_person = 'Contact person is required';
    if (!formData.contact_number.trim()) newErrors.contact_number = 'Contact number is required';
    if (!formData.max_capacity || Number(formData.max_capacity) <= 0) newErrors.max_capacity = 'Valid capacity is required';
    if (formData.current_enrollment !== '' && Number(formData.current_enrollment) < 0) newErrors.current_enrollment = 'Enrollment cannot be negative';
    if (!formData.latitude && formData.latitude !== 0) newErrors.latitude = 'Latitude is required';
    if (!formData.longitude && formData.longitude !== 0) newErrors.longitude = 'Longitude is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        barangay: Number(formData.barangay_id),
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
        max_capacity: Number(formData.max_capacity),
        current_enrollment: Number(formData.current_enrollment || 0),
        total_area: formData.total_area === '' ? null : Number(formData.total_area),
        total_staff: formData.total_staff === '' ? 0 : Number(formData.total_staff),
        qualified_caregivers: formData.qualified_caregivers === '' ? 0 : Number(formData.qualified_caregivers),
        volunteers: formData.volunteers === '' ? 0 : Number(formData.volunteers),
      };
      delete payload.barangay_id;

      if (isEditMode) {
        await api.put(`/cdcs/${cdcId}/`, payload);
        alert('CDC updated successfully!');
        navigate(`/admin/daycare-centers/${cdcId}`);
      } else {
        await api.post('/cdcs/', payload);
        alert('CDC registered successfully!');
        setFormData(initialFormData);
      }
      setErrors({});
    } catch (error) {
      console.error(`Failed to ${isEditMode ? 'update' : 'register'} CDC:`, error);
      if (error.response?.data) {
        setErrors(error.response.data);
      } else {
        alert(`Failed to ${isEditMode ? 'update' : 'register'} CDC. Please try again.`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl rounded-lg bg-white p-8 shadow-lg">
      <div className="mb-6 border-b-4 border-blue-600 pb-4">
        {isEditMode ? (
          <Link to={`/admin/daycare-centers/${cdcId}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800">
            Back to CDC Profile
          </Link>
        ) : null}
        <h1 className="mt-2 text-center text-3xl font-bold text-gray-800">
          {isEditMode ? 'CDC EDIT FORM' : 'CDC REGISTRATION FORM'}
        </h1>
        <h2 className="mt-2 text-center text-xl font-semibold text-gray-700">
          {isEditMode ? 'Child Development Center Record Update' : 'Child Development Center Registration'}
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          {isEditMode
            ? 'Update the center profile, staffing, services, and operating details.'
            : 'Register a new Child Development Center in the system'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">I. Basic Information</h3>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">CDC Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.name ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter CDC name"
              />
              {errors.name && <p className="mt-1 text-sm text-red-500">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Barangay *</label>
              <select
                name="barangay_id"
                value={formData.barangay_id}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.barangay_id ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
              >
                <option value="">Select Barangay</option>
                {barangays.map((barangay) => (
                  <option key={barangay.id} value={barangay.id}>{barangay.name}</option>
                ))}
              </select>
              {errors.barangay_id && <p className="mt-1 text-sm text-red-500">{errors.barangay_id}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-gray-700">Full Address *</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.address ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter complete address"
              />
              {errors.address && <p className="mt-1 text-sm text-red-500">{errors.address}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Contact Person *</label>
              <input
                type="text"
                name="contact_person"
                value={formData.contact_person}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.contact_person ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter contact person name"
              />
              {errors.contact_person && <p className="mt-1 text-sm text-red-500">{errors.contact_person}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Contact Number *</label>
              <input
                type="tel"
                name="contact_number"
                value={formData.contact_number}
                onChange={handleChange}
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.contact_number ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter contact number"
              />
              {errors.contact_number && <p className="mt-1 text-sm text-red-500">{errors.contact_number}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Enter email address"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Latitude *</label>
              <input
                type="number"
                name="latitude"
                value={formData.latitude}
                onChange={handleChange}
                step="any"
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.latitude ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter latitude"
              />
              {errors.latitude && <p className="mt-1 text-sm text-red-500">{errors.latitude}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Longitude *</label>
              <input
                type="number"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                step="any"
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.longitude ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter longitude"
              />
              {errors.longitude && <p className="mt-1 text-sm text-red-500">{errors.longitude}</p>}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">II. Capacity and Operations</h3>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Maximum Capacity *</label>
              <input
                type="number"
                name="max_capacity"
                value={formData.max_capacity}
                onChange={handleChange}
                min="1"
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.max_capacity ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Enter maximum capacity"
              />
              {errors.max_capacity && <p className="mt-1 text-sm text-red-500">{errors.max_capacity}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Current Enrollment</label>
              <input
                type="number"
                name="current_enrollment"
                value={formData.current_enrollment}
                onChange={handleChange}
                min="0"
                className={`w-full rounded-lg border px-4 py-2 focus:ring-2 focus:ring-blue-100 ${
                  errors.current_enrollment ? 'border-red-500' : 'border-gray-300 focus:border-blue-600'
                }`}
                placeholder="Current number of children"
              />
              {errors.current_enrollment && <p className="mt-1 text-sm text-red-500">{errors.current_enrollment}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Operating Days</label>
              <input
                type="text"
                name="operating_days"
                value={formData.operating_days}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="e.g., Monday-Friday"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Operating Hours</label>
              <input
                type="text"
                name="operating_hours"
                value={formData.operating_hours}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="e.g., 8:00 AM - 5:00 PM"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Establishment Date</label>
              <input
                type="date"
                name="establishment_date"
                value={formData.establishment_date}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">III. Facilities</h3>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Building Type</label>
              <select
                name="building_type"
                value={formData.building_type}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select Building Type</option>
                <option value="owned">Owned Building</option>
                <option value="rented">Rented Building</option>
                <option value="barangay">Barangay Hall</option>
                <option value="school">School Facility</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Total Area (sqm)</label>
              <input
                type="number"
                name="total_area"
                value={formData.total_area}
                onChange={handleChange}
                min="0"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Enter total area in square meters"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Available Facilities</label>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="flex items-center">
                <input type="checkbox" name="has_water_supply" checked={formData.has_water_supply} onChange={handleChange} className="mr-2" />
                Water Supply
              </label>
              <label className="flex items-center">
                <input type="checkbox" name="has_sanitation" checked={formData.has_sanitation} onChange={handleChange} className="mr-2" />
                Sanitation Facilities
              </label>
              <label className="flex items-center">
                <input type="checkbox" name="has_electricity" checked={formData.has_electricity} onChange={handleChange} className="mr-2" />
                Electricity
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">IV. Programs and Services</h3>

          <div className="mb-4">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Age Groups Served</label>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="flex items-center">
                <input type="checkbox" name="offers_infant_care" checked={formData.offers_infant_care} onChange={handleChange} className="mr-2" />
                Infant Care (0-2 years)
              </label>
              <label className="flex items-center">
                <input type="checkbox" name="offers_toddler_care" checked={formData.offers_toddler_care} onChange={handleChange} className="mr-2" />
                Toddler Care (2-4 years)
              </label>
              <label className="flex items-center">
                <input type="checkbox" name="offers_preschool" checked={formData.offers_preschool} onChange={handleChange} className="mr-2" />
                Preschool (4-6 years)
              </label>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">Additional Services</label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex items-center">
                <input type="checkbox" name="has_feeding_program" checked={formData.has_feeding_program} onChange={handleChange} className="mr-2" />
                Feeding Program
              </label>
              <label className="flex items-center">
                <input type="checkbox" name="has_health_services" checked={formData.has_health_services} onChange={handleChange} className="mr-2" />
                Health Services
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">V. Staff Information</h3>
          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Total Staff</label>
              <input
                type="number"
                name="total_staff"
                value={formData.total_staff}
                onChange={handleChange}
                min="0"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Total number of staff"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Qualified Caregivers</label>
              <input
                type="number"
                name="qualified_caregivers"
                value={formData.qualified_caregivers}
                onChange={handleChange}
                min="0"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Number of qualified caregivers"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Volunteers</label>
              <input
                type="number"
                name="volunteers"
                value={formData.volunteers}
                onChange={handleChange}
                min="0"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Number of volunteers"
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 text-xl font-semibold text-gray-800">VI. Additional Information</h3>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Purpose of Registration</label>
              <textarea
                name="registration_purpose"
                value={formData.registration_purpose}
                onChange={handleChange}
                rows="3"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Describe the purpose and goals of this CDC"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Special Notes</label>
              <textarea
                name="special_notes"
                value={formData.special_notes}
                onChange={handleChange}
                rows="3"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                placeholder="Any additional information or special requirements"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-center gap-4 pt-6">
          {isEditMode ? (
            <Link
              to={`/admin/daycare-centers/${cdcId}`}
              className="rounded-lg border border-gray-300 px-8 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Cancel
            </Link>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (isEditMode ? 'Updating CDC...' : 'Registering CDC...') : (isEditMode ? 'Save Changes' : 'Register CDC')}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CDCRegistrationForm;
