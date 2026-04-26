import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Pane,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api';

const DEFAULT_CENTER = [13.9411, 121.6177];
const LUCENA_CITY_BOUNDS = [
  [13.89, 121.56],
  [13.99, 121.71],
];
const LUCENA_CITY_BOUNDS_OBJECT = L.latLngBounds(LUCENA_CITY_BOUNDS);

const STATUS_STYLES = {
  stable: {
    label: 'Stable Capacity',
    marker: '#1d8f6a',
    glow: '#6ee7b7',
    panel: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-900',
  },
  near_capacity: {
    label: 'Near Capacity',
    marker: '#d97706',
    glow: '#fdba74',
    panel: 'border-amber-200 bg-amber-50 text-amber-900',
    badge: 'bg-amber-100 text-amber-900',
  },
  service_gap: {
    label: 'Service Gap',
    marker: '#dc2626',
    glow: '#fca5a5',
    panel: 'border-rose-200 bg-rose-50 text-rose-900',
    badge: 'bg-rose-100 text-rose-900',
  },
};

const NEED_LEVEL_STYLES = {
  watch: {
    label: 'Watch Need',
    marker: '#0f766e',
    glow: '#5eead4',
    panel: 'border-teal-200 bg-teal-50 text-teal-900',
    badge: 'bg-teal-100 text-teal-900',
  },
  elevated: {
    label: 'Elevated Need',
    marker: '#c2410c',
    glow: '#fdba74',
    panel: 'border-orange-200 bg-orange-50 text-orange-900',
    badge: 'bg-orange-100 text-orange-900',
  },
  critical: {
    label: 'Critical Need',
    marker: '#be123c',
    glow: '#fda4af',
    panel: 'border-rose-200 bg-rose-50 text-rose-900',
    badge: 'bg-rose-100 text-rose-900',
  },
};

const VIEW_MODES = {
  combined: {
    title: 'Combined Priority',
    description: 'Balances center strain with barangay need so the map highlights where expansion matters most.',
  },
  utilization: {
    title: 'Operational Load',
    description: 'Focuses on whether a center can handle current enrollment with its active session schedule.',
  },
  demand: {
    title: 'Community Need',
    description: 'Highlights barangays with larger unenrolled-child gaps and public CDC coverage needs.',
  },
};

const getStatusStyle = (status) => STATUS_STYLES[status] || STATUS_STYLES.stable;
const getNeedStyle = (level) => NEED_LEVEL_STYLES[level] || NEED_LEVEL_STYLES.watch;

const getUtilizationTone = (utilization) => {
  if (utilization >= 100) return '#dc2626';
  if (utilization >= 85) return '#d97706';
  return '#1d8f6a';
};

const getNeedTone = (score) => {
  if (score >= 70) return '#be123c';
  if (score >= 35) return '#c2410c';
  return '#0f766e';
};

const getCombinedTone = (score) => {
  if (score >= 75) return '#b91c1c';
  if (score >= 45) return '#c2410c';
  return '#0f766e';
};

const getMarkerRadius = (effectiveCapacity) => {
  if (!effectiveCapacity) return 10;
  return Math.max(10, Math.min(24, Math.round(Math.sqrt(effectiveCapacity) * 1.8)));
};

const getGlowRadius = (utilization, effectiveCapacity) => {
  const base = Math.max(180, Math.min(560, effectiveCapacity * 6));
  return Math.round(base * (0.7 + Math.min(utilization, 130) / 130));
};

const formatPercent = (value) => `${Number(value || 0).toFixed(1)}%`;

const FitToData = ({ points, selectedId }) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) {
      map.setView(DEFAULT_CENTER, 13);
      map.setMaxBounds(LUCENA_CITY_BOUNDS_OBJECT);
      return;
    }

    map.setMaxBounds(LUCENA_CITY_BOUNDS_OBJECT);

    if (selectedId) {
      const activePoint = points.find((item) => item.id === selectedId);
      if (activePoint) {
        const selectedLatLng = L.latLng(activePoint.lat, activePoint.lng);
        const safeLatLng = LUCENA_CITY_BOUNDS_OBJECT.contains(selectedLatLng)
          ? selectedLatLng
          : L.latLng(DEFAULT_CENTER[0], DEFAULT_CENTER[1]);

        map.flyTo(safeLatLng, 15, { duration: 0.75 });
        return;
      }
    }

    const validPoints = points.filter((item) =>
      LUCENA_CITY_BOUNDS_OBJECT.contains(L.latLng(item.lat, item.lng))
    );

    if (!validPoints.length) {
      map.setView(DEFAULT_CENTER, 13);
      return;
    }

    const bounds = L.latLngBounds(validPoints.map((item) => [item.lat, item.lng]));
    if (bounds.isValid()) {
      const boundedFit = bounds.pad(0.18);
      const targetBounds = L.latLngBounds(
        [
          Math.max(boundedFit.getSouth(), LUCENA_CITY_BOUNDS_OBJECT.getSouth()),
          Math.max(boundedFit.getWest(), LUCENA_CITY_BOUNDS_OBJECT.getWest()),
        ],
        [
          Math.min(boundedFit.getNorth(), LUCENA_CITY_BOUNDS_OBJECT.getNorth()),
          Math.min(boundedFit.getEast(), LUCENA_CITY_BOUNDS_OBJECT.getEast()),
        ]
      );

      map.fitBounds(targetBounds, {
        padding: [36, 36],
        maxZoom: 14,
      });
    }
  }, [map, points, selectedId]);

  return null;
};

const HeatmapMap = ({ expanded = false, expandHref = '', exitHref = '' }) => {
  const [cdcs, setCdcs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [showCoverageHalo, setShowCoverageHalo] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [viewMode, setViewMode] = useState('combined');

  useEffect(() => {
    setLoading(true);
    api
      .get('/heatmap/')
      .then((res) => {
        setCdcs(Array.isArray(res.data) ? res.data.filter((item) => item.lat && item.lng) : []);
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => setLoading(false));
  }, []);

  const enrichedCdcs = useMemo(() => {
    const items = selectedStatus === 'all'
      ? cdcs
      : cdcs.filter((cdc) => cdc.status === selectedStatus);

    return [...items]
      .map((cdc) => ({
        ...cdc,
        combined_priority: Number(
          Math.min(100, (Number(cdc.utilization || 0) * 0.45) + (Number(cdc.need_score || 0) * 0.55)).toFixed(1)
        ),
      }))
      .sort((left, right) => {
        if (right.combined_priority !== left.combined_priority) {
          return right.combined_priority - left.combined_priority;
        }
        return left.name.localeCompare(right.name);
      });
  }, [cdcs, selectedStatus]);

  useEffect(() => {
    if (selectedId && !enrichedCdcs.some((item) => item.id === selectedId)) {
      setSelectedId(null);
    }
  }, [enrichedCdcs, selectedId]);

  const stats = useMemo(() => {
    const summary = cdcs.reduce(
      (accumulator, cdc) => {
        accumulator.total += 1;
        accumulator.enrollment += Number(cdc.enrollment || 0);
        accumulator.effective_capacity += Number(cdc.effective_capacity || 0);
        accumulator.available_slots += Number(cdc.available_slots || 0);
        accumulator.service_gap += Number(cdc.excess_children || 0);
        accumulator.total_gap_0_5 += Number(cdc.barangay_gap?.total_gap_0_5 || 0);
        accumulator.public_cdc_gap_2_4 += Number(cdc.barangay_gap?.public_cdc_gap_2_4 || 0);
        accumulator.vulnerable_gap += Number(cdc.barangay_gap?.vulnerable_unenrolled || 0);
        accumulator[cdc.status] += 1;
        accumulator[`need_${cdc.need_level}`] += 1;
        return accumulator;
      },
      {
        total: 0,
        stable: 0,
        near_capacity: 0,
        service_gap: 0,
        need_watch: 0,
        need_elevated: 0,
        need_critical: 0,
        enrollment: 0,
        effective_capacity: 0,
        available_slots: 0,
        total_gap_0_5: 0,
        public_cdc_gap_2_4: 0,
        vulnerable_gap: 0,
      }
    );

    const avgUtilization = summary.effective_capacity
      ? (summary.enrollment / summary.effective_capacity) * 100
      : 0;
    const avgNeedScore = summary.total
      ? cdcs.reduce((total, cdc) => total + Number(cdc.need_score || 0), 0) / summary.total
      : 0;

    return {
      ...summary,
      avgUtilization,
      avgNeedScore,
    };
  }, [cdcs]);

  const focusCdc = selectedId
    ? enrichedCdcs.find((item) => item.id === selectedId) || null
    : enrichedCdcs[0] || null;

  const getVisualStyle = (cdc) => {
    if (viewMode === 'utilization') {
      const style = getStatusStyle(cdc.status);
      return {
        marker: style.marker,
        glow: style.glow,
        label: 'Session Utilization',
        value: Number(cdc.utilization || 0),
        tone: getUtilizationTone(cdc.utilization),
      };
    }

    if (viewMode === 'demand') {
      const style = getNeedStyle(cdc.need_level);
      return {
        marker: style.marker,
        glow: style.glow,
        label: 'Need Score',
        value: Number(cdc.need_score || 0),
        tone: getNeedTone(cdc.need_score),
      };
    }

    return {
      marker: getCombinedTone(cdc.combined_priority),
      glow: cdc.combined_priority >= 75 ? '#fca5a5' : cdc.combined_priority >= 45 ? '#fdba74' : '#5eead4',
      label: 'Combined Priority',
      value: Number(cdc.combined_priority || 0),
      tone: getCombinedTone(cdc.combined_priority),
    };
  };

  const getHaloRadius = (cdc) => {
    const base = getGlowRadius(cdc.utilization, cdc.effective_capacity);
    if (viewMode === 'utilization') return base;
    if (viewMode === 'demand') return Math.round(base * (0.65 + Math.min(cdc.need_score, 100) / 100));
    return Math.round(base * (0.6 + Math.min(cdc.combined_priority, 100) / 100));
  };

  const getDisplayRadius = (cdc) => {
    const base = getMarkerRadius(cdc.effective_capacity);
    if (viewMode === 'utilization') return base;
    if (viewMode === 'demand') {
      return Math.max(base, Math.min(28, 10 + Math.round((cdc.barangay_gap?.public_cdc_gap_2_4 || 0) / 8)));
    }
    return Math.max(base, Math.min(30, 10 + Math.round(cdc.combined_priority / 8)));
  };

  const renderMapCanvas = (height, minHeight) => (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={13}
      minZoom={12}
      maxZoom={17}
      maxBounds={LUCENA_CITY_BOUNDS}
      maxBoundsViscosity={1.0}
      style={{ height, minHeight, width: '100%' }}
      scrollWheelZoom
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />

      <FitToData points={enrichedCdcs} selectedId={selectedId} />

      <Pane name="coverage-halo" style={{ zIndex: 350 }} />
      <Pane name="center-markers" style={{ zIndex: 450 }} />

      {showCoverageHalo &&
        enrichedCdcs.map((cdc) => {
          const visual = getVisualStyle(cdc);
          return (
            <Circle
              key={`halo-${cdc.id}`}
              center={[cdc.lat, cdc.lng]}
              radius={getHaloRadius(cdc)}
              pathOptions={{
                pane: 'coverage-halo',
                color: visual.glow,
                weight: 0,
                fillColor: visual.marker,
                fillOpacity: viewMode === 'combined' ? 0.18 : viewMode === 'demand' ? 0.16 : cdc.status === 'service_gap' ? 0.22 : cdc.status === 'near_capacity' ? 0.14 : 0.1,
              }}
            />
          );
        })}

      {showMarkers &&
        enrichedCdcs.map((cdc) => {
          const statusStyle = getStatusStyle(cdc.status);
          const needStyle = getNeedStyle(cdc.need_level);
          const visual = getVisualStyle(cdc);

          return (
            <CircleMarker
              key={cdc.id}
              center={[cdc.lat, cdc.lng]}
              radius={getDisplayRadius(cdc)}
              eventHandlers={{ click: () => setSelectedId(cdc.id) }}
              pathOptions={{
                pane: 'center-markers',
                color: selectedId === cdc.id ? '#0f172a' : '#ffffff',
                weight: selectedId === cdc.id ? 4 : 3,
                fillColor: visual.marker,
                fillOpacity: 0.88,
              }}
            >
              <Popup>
                <div className="min-w-[280px] text-sm text-slate-700">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-slate-900">{cdc.name}</p>
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{cdc.barangay}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyle.badge}`}>
                        {statusStyle.label}
                      </span>
                      <span className={`rounded-full px-2 py-1 text-xs font-semibold ${needStyle.badge}`}>
                        {needStyle.label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        <span>{visual.label}</span>
                        <span style={{ color: visual.tone }}>{formatPercent(visual.value)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            width: `${Math.min(visual.value, 100)}%`,
                            backgroundColor: visual.tone,
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-2xl bg-slate-50 p-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Enrollment</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.enrollment}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Effective Capacity</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.effective_capacity}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Per Session</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.capacity_per_session}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Sessions Per Day</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.sessions_per_day}</p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <p className="font-semibold text-slate-900">Operational Summary</p>
                      <p className="mt-1 text-slate-600">
                        Needs {cdc.sessions_needed} session{cdc.sessions_needed === 1 ? '' : 's'} to serve current enrollment.
                      </p>
                      <p className="mt-2 text-slate-600">
                        {cdc.excess_children > 0
                          ? `${cdc.excess_children} children are beyond the current session schedule.`
                          : `${cdc.available_slots} session slots remain available.`}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-slate-900">Barangay Need Snapshot</p>
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${needStyle.badge}`}>
                          {needStyle.label}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Gap Age 0-5</p>
                          <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.barangay_gap?.total_gap_0_5 || 0}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Public CDC Gap 2-4</p>
                          <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.barangay_gap?.public_cdc_gap_2_4 || 0}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Vulnerable Gap</p>
                          <p className="mt-1 text-lg font-semibold text-slate-900">{cdc.barangay_gap?.vulnerable_unenrolled || 0}</p>
                        </div>
                        <div className="rounded-2xl bg-white p-3">
                          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Enrollment Rate 0-5</p>
                          <p className="mt-1 text-lg font-semibold text-slate-900">{formatPercent(cdc.barangay_gap?.enrollment_rate_0_5 || 0)}</p>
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
  );

  if (loading) {
    return (
      <div className="rounded-[28px] border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(14,116,144,0.12),_transparent_40%),linear-gradient(145deg,#f8fafc,#e2e8f0)] p-8">
        <div className={`flex ${expanded ? 'h-[78vh] min-h-[760px]' : 'h-[680px]'} items-center justify-center`}>
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-cyan-600" />
            <p className="text-sm font-medium text-slate-700">Loading daycare coverage map...</p>
          </div>
        </div>
      </div>
    );
  }

  if (expanded) {
    return (
      <div className="overflow-hidden rounded-[32px] border border-slate-300 bg-white shadow-[0_30px_80px_-50px_rgba(15,23,42,0.55)]">
        <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#eff6ff,#ecfeff_55%,#f8fafc)] px-5 py-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-cyan-700">Expanded Heatmap</p>
                <h3 className="mt-1 text-2xl font-semibold text-slate-900">Daycare service pressure across barangays</h3>
                <p className="mt-2 text-sm text-slate-600">
                  This view is focused on the full interactive map only.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {exitHref ? (
                  <Link
                    to={exitHref}
                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    Exit Full Map
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedStatus('all')}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  selectedStatus === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                All Centers
              </button>
              {Object.entries(STATUS_STYLES).map(([key, style]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedStatus(key)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    selectedStatus === key ? 'text-white' : `${style.badge} hover:opacity-90`
                  }`}
                  style={selectedStatus === key ? { backgroundColor: style.marker } : undefined}
                >
                  {style.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(VIEW_MODES).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewMode(key)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    viewMode === key ? 'bg-cyan-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {value.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCoverageHalo((current) => !current)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  showCoverageHalo ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                }`}
              >
                {showCoverageHalo ? 'Hide Halo' : 'Show Halo'}
              </button>
              <button
                type="button"
                onClick={() => setShowMarkers((current) => !current)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  showMarkers ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                }`}
              >
                {showMarkers ? 'Hide Markers' : 'Show Markers'}
              </button>
            </div>
          </div>
        </div>

        {renderMapCanvas('calc(100vh - 220px)', '780px')}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Centers Mapped</p>
            <p className="mt-3 text-4xl font-bold text-slate-900">{stats.total}</p>
            <p className="mt-2 text-sm text-slate-500">Filtered live from registered CDC coordinates.</p>
          </div>
          <div className="rounded-3xl border border-cyan-200 bg-cyan-50 p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-700">Network Utilization</p>
            <p className="mt-3 text-4xl font-bold text-cyan-950">{formatPercent(stats.avgUtilization)}</p>
            <p className="mt-2 text-sm text-cyan-800">
              {stats.enrollment} children across {stats.effective_capacity} daily session slots.
            </p>
          </div>
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.22em] text-amber-700">Public CDC Gap Ages 2-4</p>
            <p className="mt-3 text-4xl font-bold text-amber-950">{stats.public_cdc_gap_2_4}</p>
            <p className="mt-2 text-sm text-amber-800">Barangay-level need basis currently driving SNP planning.</p>
          </div>
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.22em] text-rose-700">Vulnerable Unenrolled</p>
            <p className="mt-3 text-4xl font-bold text-rose-950">{stats.vulnerable_gap}</p>
            <p className="mt-2 text-sm text-rose-800">Children needing targeted outreach in vulnerable households.</p>
          </div>
        </div>

        <div className="rounded-[28px] border border-slate-200 bg-slate-950 p-5 text-slate-50 shadow-sm">
          <p className="text-xs uppercase tracking-[0.24em] text-cyan-200">How To Read It</p>
          <h3 className="mt-2 text-xl font-semibold">One map, three planning questions.</h3>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Switch views to inspect operational strain, unmet community need, or a combined priority score that weighs
            both. This makes the map useful for day-to-day scheduling and long-range expansion planning.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {Object.entries(STATUS_STYLES).map(([key, style]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedStatus((current) => (current === key ? 'all' : key))}
                className={`rounded-2xl border px-4 py-3 text-left transition ${
                  selectedStatus === key ? 'border-white bg-white/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: style.marker }} />
                  {style.label}
                </span>
                <p className="mt-2 text-2xl font-bold">{stats[key]}</p>
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
            Average need score: <span className="font-semibold text-white">{formatPercent(stats.avgNeedScore)}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="overflow-hidden rounded-[32px] border border-slate-300 bg-white shadow-[0_30px_80px_-50px_rgba(15,23,42,0.55)]">
          <div className="border-b border-slate-200 bg-[linear-gradient(135deg,#eff6ff,#ecfeff_55%,#f8fafc)] px-5 py-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-cyan-700">Interactive Heatmap</p>
                <h3 className="mt-1 text-2xl font-semibold text-slate-900">Daycare service pressure across barangays</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Filter by center status, then switch what the map emphasizes without leaving the dashboard.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {expandHref && !expanded ? (
                  <button
                    onClick={() => setSelectedStatus('all')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      selectedStatus === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All Centers
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedStatus('all')}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      selectedStatus === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All Centers
                  </button>
                )}
                {Object.entries(STATUS_STYLES).map(([key, style]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedStatus(key)}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                      selectedStatus === key ? 'text-white' : `${style.badge} hover:opacity-90`
                    }`}
                    style={selectedStatus === key ? { backgroundColor: style.marker } : undefined}
                  >
                    {style.label}
                  </button>
                ))}
                {expandHref && !expanded ? (
                  <Link
                    to={expandHref}
                    className="rounded-full bg-cyan-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-800"
                  >
                    Expand Map
                  </Link>
                ) : null}
                {expanded && exitHref ? (
                  <Link
                    to={exitHref}
                    className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                  >
                    Exit Full Map
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(VIEW_MODES).map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewMode(key)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    viewMode === key ? 'bg-cyan-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {value.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCoverageHalo((current) => !current)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  showCoverageHalo ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                }`}
              >
                {showCoverageHalo ? 'Hide Halo' : 'Show Halo'}
              </button>
              <button
                type="button"
                onClick={() => setShowMarkers((current) => !current)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  showMarkers ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                }`}
              >
                {showMarkers ? 'Hide Markers' : 'Show Markers'}
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-cyan-100 bg-cyan-50 px-4 py-3 text-sm text-cyan-950">
              <span className="font-semibold">{VIEW_MODES[viewMode].title}:</span> {VIEW_MODES[viewMode].description}
            </div>
          </div>

          {renderMapCanvas('720px', '720px')}
        </div>

        <div className="space-y-4">
          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Legend</p>
            <div className="mt-4 space-y-3">
              {(viewMode === 'demand' ? Object.entries(NEED_LEVEL_STYLES) : Object.entries(STATUS_STYLES)).map(([key, style]) => (
                <div key={key} className={`rounded-2xl border p-4 ${style.panel}`}>
                  <div className="flex items-center gap-3">
                    <span className="inline-block h-4 w-4 rounded-full" style={{ backgroundColor: style.marker }} />
                    <p className="font-semibold">{style.label}</p>
                  </div>
                  <p className="mt-2 text-sm">
                    {viewMode !== 'demand' && key === 'stable' && 'Enrollment fits comfortably within the current session plan.'}
                    {viewMode !== 'demand' && key === 'near_capacity' && 'The center still fits demand, but extra growth will create scheduling pressure.'}
                    {viewMode !== 'demand' && key === 'service_gap' && 'Current enrollment exceeds what the active session schedule can serve.'}
                    {viewMode === 'demand' && key === 'watch' && 'The barangay has measurable unmet need, but not yet at the top of the planning queue.'}
                    {viewMode === 'demand' && key === 'elevated' && 'The barangay has meaningful public CDC or unenrolled-child gaps that warrant planning attention.'}
                    {viewMode === 'demand' && key === 'critical' && 'The barangay combines high public CDC gap, unenrolled children, or vulnerable child gaps.'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Focus List</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedStatus === 'all' ? 'All mapped centers' : getStatusStyle(selectedStatus).label}
                </h3>
              </div>
              <p className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {enrichedCdcs.length} shown
              </p>
            </div>

            <div className="mt-4 max-h-[470px] space-y-3 overflow-y-auto pr-1">
              {enrichedCdcs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">
                  No mapped centers match the current filter.
                </div>
              )}

              {enrichedCdcs.map((cdc) => {
                const statusStyle = getStatusStyle(cdc.status);
                const needStyle = getNeedStyle(cdc.need_level);
                const isActive = focusCdc?.id === cdc.id;

                return (
                  <button
                    key={`list-${cdc.id}`}
                    type="button"
                    onClick={() => setSelectedId(cdc.id)}
                    className={`w-full rounded-3xl border p-4 text-left transition ${
                      isActive
                        ? 'border-slate-900 bg-slate-900 text-white shadow-lg'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>{cdc.name}</p>
                        <p className={`text-sm ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>{cdc.barangay}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${isActive ? 'bg-white/15 text-white' : statusStyle.badge}`}>
                          {statusStyle.label}
                        </span>
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${isActive ? 'bg-white/10 text-white' : needStyle.badge}`}>
                          {needStyle.label}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-4 gap-2 text-sm">
                      <div className={`rounded-2xl p-3 ${isActive ? 'bg-white/10' : 'bg-slate-50'}`}>
                        <p className={isActive ? 'text-slate-300' : 'text-slate-500'}>Utilization</p>
                        <p className={`mt-1 font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>{formatPercent(cdc.utilization)}</p>
                      </div>
                      <div className={`rounded-2xl p-3 ${isActive ? 'bg-white/10' : 'bg-slate-50'}`}>
                        <p className={isActive ? 'text-slate-300' : 'text-slate-500'}>Slots Left</p>
                        <p className={`mt-1 font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>{cdc.available_slots}</p>
                      </div>
                      <div className={`rounded-2xl p-3 ${isActive ? 'bg-white/10' : 'bg-slate-50'}`}>
                        <p className={isActive ? 'text-slate-300' : 'text-slate-500'}>Gap</p>
                        <p className={`mt-1 font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>{cdc.excess_children}</p>
                      </div>
                      <div className={`rounded-2xl p-3 ${isActive ? 'bg-white/10' : 'bg-slate-50'}`}>
                        <p className={isActive ? 'text-slate-300' : 'text-slate-500'}>Need Score</p>
                        <p className={`mt-1 font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>{formatPercent(cdc.need_score)}</p>
                      </div>
                    </div>
                    <p className={`mt-3 text-sm ${isActive ? 'text-slate-300' : 'text-slate-600'}`}>
                      Barangay 0-5 gap: {cdc.barangay_gap?.total_gap_0_5 || 0}, public CDC 2-4 gap: {cdc.barangay_gap?.public_cdc_gap_2_4 || 0}, vulnerable gap: {cdc.barangay_gap?.vulnerable_unenrolled || 0}.
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeatmapMap;
