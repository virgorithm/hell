import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  Polyline,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api';

const DEFAULT_CENTER = [13.9411, 121.6177];
const LUCENA_CITY_BOUNDS = [
  [13.89, 121.56],
  [13.99, 121.71],
];

// Define Lucena City boundary coordinates (approximate polygon)
const LUCENA_CITY_BOUNDARY = [
  [13.89, 121.56],
  [13.89, 121.71],
  [13.99, 121.71],
  [13.99, 121.56],
  [13.89, 121.56], // Close the polygon
];

const FitToData = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) {
      map.setView(DEFAULT_CENTER, 14); // Increased zoom level for better focus
      return;
    }

    const bounds = L.latLngBounds(points.map((item) => [item.lat, item.lng]));
    if (bounds.isValid()) {
      // Ensure bounds stay within Lucena City
      const constrainedBounds = L.latLngBounds(
        [
          Math.max(bounds.getSouth(), LUCENA_CITY_BOUNDS[0][0]),
          Math.max(bounds.getWest(), LUCENA_CITY_BOUNDS[0][1]),
        ],
        [
          Math.min(bounds.getNorth(), LUCENA_CITY_BOUNDS[1][0]),
          Math.min(bounds.getEast(), LUCENA_CITY_BOUNDS[1][1]),
        ]
      );

      map.fitBounds(constrainedBounds, {
        padding: [20, 20],
        maxZoom: 16, // Allow higher zoom for better detail
      });
    }
  }, [map, points]);

  return null;
};

const PopulationMapPage = () => {
  const [populationData, setPopulationData] = useState([]);
  const [enrollmentData, setEnrollmentData] = useState([]);
  const [gapAnalysis, setGapAnalysis] = useState([]);
  const [cdcData, setCdcData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('population');
  const [selectedBarangay, setSelectedBarangay] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [popRes, enrollRes, gapRes, cdcRes] = await Promise.all([
          api.get('/integration/population-metrics/'),
          api.get('/integration/enrollment/'),
          api.get('/integration/gap-analysis/'),
          api.get('/cdcs/'),
        ]);

        setPopulationData(popRes.data || []);
        setEnrollmentData(enrollRes.data || []);
        setGapAnalysis(gapRes.data || []);
        setCdcData(cdcRes.data || []);
      } catch (err) {
        console.error('Error fetching map data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const barangayData = useMemo(() => {
    // Group CDC data by barangay and calculate aggregated metrics
    const barangayMap = new Map();

    // First, collect all unique barangays from CDC data
    cdcData.forEach(cdc => {
      const barangayName = cdc.barangay?.name || 'Unknown';
      if (!barangayMap.has(barangayName)) {
        barangayMap.set(barangayName, {
          name: barangayName,
          cdcs: [],
          lat: cdc.latitude,
          lng: cdc.longitude,
          population: { total: 0, children_0_5: 0, vulnerable: 0 },
          enrollment: { total: 0, preschool: 0, feeding: 0 },
          gaps: { total_gap: 0, unserved: 0, coverage_rate: 0 },
        });
      }
      barangayMap.get(barangayName).cdcs.push(cdc);
    });

    // Update representative location (average of all CDCs in barangay)
    barangayMap.forEach(barangay => {
      if (barangay.cdcs.length > 1) {
        const avgLat = barangay.cdcs.reduce((sum, cdc) => sum + cdc.latitude, 0) / barangay.cdcs.length;
        const avgLng = barangay.cdcs.reduce((sum, cdc) => sum + cdc.longitude, 0) / barangay.cdcs.length;
        barangay.lat = avgLat;
        barangay.lng = avgLng;
      }
    });

    // Now enrich with population, enrollment, and gap data
    barangayMap.forEach(barangay => {
      const popData = populationData.find(item => item.barangay?.name === barangay.name);
      const enrollData = enrollmentData.find(item => item.barangay?.name === barangay.name);
      const gapData = gapAnalysis.find(item => item.barangay?.name === barangay.name);

      if (popData) {
        barangay.population = {
          total: popData.total_population || 0,
          children_0_5: (popData.children_0_2 || 0) + (popData.children_3_5 || 0),
          vulnerable: popData.vulnerable_children_count || 0,
        };
      }

      if (enrollData) {
        barangay.enrollment = {
          total: enrollData.daycare_enrollment || 0,
          preschool: enrollData.preschool_enrollment || 0,
          feeding: enrollData.feeding_program_enrollment || 0,
        };
      }

      if (gapData) {
        barangay.gaps = {
          total_gap: gapData.total_gap_0_5 || 0,
          unserved: gapData.unserved_children || 0,
          coverage_rate: gapData.coverage_rate || 0,
        };
      }

      // Calculate aggregated CDC metrics
      barangay.cdc_count = barangay.cdcs.length;
      barangay.total_capacity = barangay.cdcs.reduce((sum, cdc) => sum + (cdc.max_capacity || 0), 0);
      barangay.total_enrollment = barangay.cdcs.reduce((sum, cdc) => sum + (cdc.current_enrollment || 0), 0);
    });

    return Array.from(barangayMap.values());
  }, [populationData, enrollmentData, gapAnalysis, cdcData]);

  const getMarkerStyle = (barangay) => {
    let value, color, radius;

    switch (viewMode) {
      case 'population':
        value = barangay.population.children_0_5;
        color = value > 500 ? '#ef4444' : value > 200 ? '#f97316' : '#22c55e';
        radius = Math.max(10, Math.min(30, Math.sqrt(value) * 0.8));
        break;
      case 'enrollment':
        value = barangay.enrollment.total;
        color = value > 100 ? '#3b82f6' : value > 50 ? '#06b6d4' : '#10b981';
        radius = Math.max(10, Math.min(30, Math.sqrt(value) * 1.2));
        break;
      case 'capacity':
        value = barangay.total_capacity;
        const utilization = barangay.total_capacity > 0 ? (barangay.total_enrollment / barangay.total_capacity) * 100 : 0;
        color = utilization > 90 ? '#dc2626' : utilization > 70 ? '#d97706' : '#16a34a';
        radius = Math.max(10, Math.min(30, Math.sqrt(value || 1) * 0.5));
        break;
      case 'gaps':
        value = barangay.gaps.total_gap;
        color = value > 50 ? '#dc2626' : value > 20 ? '#ea580c' : '#16a34a';
        radius = Math.max(10, Math.min(30, Math.sqrt(value || 1) * 1.5));
        break;
      default:
        color = '#6b7280';
        radius = 15;
    }

    return { color, radius, value };
  };

  const getViewModeInfo = () => {
    switch (viewMode) {
      case 'population':
        return {
          title: 'Population Density',
          description: 'Children aged 0-5 years by barangay',
          unit: 'children',
        };
      case 'enrollment':
        return {
          title: 'Program Enrollment',
          description: 'Current enrollment in daycare and preschool programs',
          unit: 'enrolled',
        };
      case 'capacity':
        return {
          title: 'CDC Capacity',
          description: 'Total capacity and current utilization of daycare centers',
          unit: 'capacity',
        };
      case 'gaps':
        return {
          title: 'Service Gaps',
          description: 'Unserved children needing daycare services',
          unit: 'gap',
        };
      default:
        return { title: 'Overview', description: '', unit: '' };
    }
  };

  if (loading) {
    return (
      <div className="rounded-[28px] border border-slate-200 bg-white p-8">
        <div className="flex h-[600px] items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-cyan-600" />
            <p className="text-sm font-medium text-slate-700">Loading map visualization data...</p>
          </div>
        </div>
      </div>
    );
  }

  const viewInfo = getViewModeInfo();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Map Visualization</h1>
            <p className="mt-1 text-sm text-slate-600">
              Geographic visualization of population data and service coverage focused on Lucena City barangays
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* View Mode Selector */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { key: 'population', label: 'Population Density' },
            { key: 'enrollment', label: 'Program Enrollment' },
            { key: 'capacity', label: 'CDC Capacity' },
            { key: 'gaps', label: 'Service Gaps' },
          ].map((mode) => (
            <button
              key={mode.key}
              onClick={() => setViewMode(mode.key)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                viewMode === mode.key
                  ? 'bg-cyan-700 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {/* Current View Info */}
        <div className="mt-4 rounded-2xl border border-cyan-100 bg-cyan-50 px-4 py-3 text-sm text-cyan-950">
          <span className="font-semibold">{viewInfo.title}:</span> {viewInfo.description}
        </div>
      </div>

      {/* Map Container */}
      <div className="rounded-[28px] border border-slate-200 bg-white shadow-sm overflow-hidden">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={14}
          minZoom={13}
          maxZoom={18}
          maxBounds={LUCENA_CITY_BOUNDS}
          maxBoundsViscosity={1.0}
          style={{ height: '600px', width: '100%' }}
          scrollWheelZoom
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />

          {/* Lucena City Boundary */}
          <Polyline
            positions={LUCENA_CITY_BOUNDARY}
            pathOptions={{
              color: '#1e40af',
              weight: 3,
              opacity: 0.8,
              dashArray: '10, 10',
            }}
          />

          <FitToData points={barangayData} />

          {barangayData.map((barangay) => {
            const style = getMarkerStyle(barangay);
            return (
              <CircleMarker
                key={`${barangay.name}-${viewMode}`}
                center={[barangay.lat, barangay.lng]}
                radius={style.radius}
                pathOptions={{
                  color: selectedBarangay === barangay.name ? '#0f172a' : '#ffffff',
                  weight: selectedBarangay === barangay.name ? 4 : 3,
                  fillColor: style.color,
                  fillOpacity: 0.85,
                }}
                eventHandlers={{
                  click: () => setSelectedBarangay(
                    selectedBarangay === barangay.name ? null : barangay.name
                  ),
                }}
              >
                <Popup>
                  <div className="min-w-[300px] text-sm text-slate-700">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold text-slate-900">{barangay.name}</p>
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Barangay</p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-4">
                      {/* Population Section */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <p className="font-semibold text-slate-900">Population Data</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-slate-500">Total Population</p>
                            <p className="font-semibold text-slate-900">{barangay.population.total.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-slate-500">Children 0-5</p>
                            <p className="font-semibold text-slate-900">{barangay.population.children_0_5}</p>
                          </div>
                          <div>
                            <p className="text-slate-500">Vulnerable Children</p>
                            <p className="font-semibold text-slate-900">{barangay.population.vulnerable}</p>
                          </div>
                        </div>
                      </div>

                      {/* Enrollment Section */}
                      <div className="rounded-2xl border border-slate-200 bg-blue-50 p-3">
                        <p className="font-semibold text-slate-900">Program Enrollment</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-blue-600">Daycare</p>
                            <p className="font-semibold text-slate-900">{barangay.enrollment.total}</p>
                          </div>
                          <div>
                            <p className="text-blue-600">Preschool</p>
                            <p className="font-semibold text-slate-900">{barangay.enrollment.preschool}</p>
                          </div>
                          <div>
                            <p className="text-blue-600">Feeding Program</p>
                            <p className="font-semibold text-slate-900">{barangay.enrollment.feeding}</p>
                          </div>
                        </div>
                      </div>

                      {/* Gaps Section */}
                      <div className="rounded-2xl border border-slate-200 bg-red-50 p-3">
                        <p className="font-semibold text-slate-900">Service Gaps</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-red-600">Total Gap 0-5</p>
                            <p className="font-semibold text-slate-900">{barangay.gaps.total_gap}</p>
                          </div>
                          <div>
                            <p className="text-red-600">Unserved Children</p>
                            <p className="font-semibold text-slate-900">{barangay.gaps.unserved}</p>
                          </div>
                          <div>
                            <p className="text-red-600">Coverage Rate</p>
                            <p className="font-semibold text-slate-900">{barangay.gaps.coverage_rate}%</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Map Legend</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <h4 className="font-medium text-slate-900 mb-2">Population Density</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                <span>Low (≤200 children)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-orange-500"></div>
                <span>Medium (201-500 children)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500"></div>
                <span>High (>500 children)</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-slate-900 mb-2">Program Enrollment</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-600"></div>
                <span>Low (≤50 enrolled)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-cyan-500"></div>
                <span>Medium (51-100 enrolled)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-blue-600"></div>
                <span>High (>100 enrolled)</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-slate-900 mb-2">CDC Capacity</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-600"></div>
                <span>Low Utilization (≤70%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-yellow-600"></div>
                <span>Medium (71-90%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-600"></div>
                <span>High (>90%)</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-slate-900 mb-2">Service Gaps</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-600"></div>
                <span>Well Served (≤20 gap)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-orange-600"></div>
                <span>Moderate Gap (21-50)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-600"></div>
                <span>Large Gap (>50)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 bg-slate-50 rounded-lg">
          <p className="text-sm text-slate-600">
            <strong>Map Focus:</strong> This visualization is centered on Lucena City with a dashed blue boundary line showing the city limits.
          </p>
          <p className="text-sm text-slate-600 mt-1">
            <strong>Marker Size:</strong> Larger markers indicate higher values in the selected view mode.
            Click on any marker to see detailed information for that barangay.
          </p>
        </div>
      </div>

      {/* Statistics Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Barangays Mapped</p>
          <p className="mt-3 text-4xl font-bold text-slate-900">{barangayData.length}</p>
        </div>
        <div className="rounded-3xl border border-cyan-200 bg-cyan-50 p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.22em] text-cyan-700">Total Children 0-5</p>
          <p className="mt-3 text-4xl font-bold text-cyan-950">
            {barangayData.reduce((sum, b) => sum + b.population.children_0_5, 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-3xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.22em] text-blue-700">Total Enrollment</p>
          <p className="mt-3 text-4xl font-bold text-blue-950">
            {barangayData.reduce((sum, b) => sum + b.enrollment.total, 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-3xl border border-purple-200 bg-purple-50 p-6 shadow-sm">
          <p className="text-xs uppercase tracking-[0.22em] text-purple-700">Total CDC Capacity</p>
          <p className="mt-3 text-4xl font-bold text-purple-950">
            {barangayData.reduce((sum, b) => sum + b.total_capacity, 0).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PopulationMapPage;