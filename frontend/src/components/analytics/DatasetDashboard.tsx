import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';
import { Map, Calendar, AlertTriangle, Shield } from 'lucide-react';
import type { DatasetSummary, DatasetHotspot } from '../../types';

interface Props {
  summary: DatasetSummary | null;
}

const PIE_COLORS = ['#8b5cf6', '#06b6d4', '#f97316', '#f59e0b', '#ec4899', '#10b981'];

/* ─── Colour helpers ──────────────────────────────────────── */
function severityColor(severity: string): string {
  switch (severity) {
    case 'Critical': return '#ef4444';
    case 'High':     return '#f97316';
    case 'Medium':   return '#f59e0b';
    default:         return '#10b981';
  }
}

function severityRadius(count: number): number {
  if (count >= 500) return 20;
  if (count >= 200) return 15;
  if (count >= 50)  return 10;
  return 6;
}

/* ─── BengaluruMap ────────────────────────────────────────── */
const BengaluruMap: React.FC<{ hotspots: DatasetHotspot[] }> = ({ hotspots }) => {
  const mapRef    = useRef<L.Map | null>(null);
  const divRef    = useRef<HTMLDivElement>(null);
  const layerRef  = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!divRef.current || mapRef.current) return;

    /* Initialize map */
    const map = L.map(divRef.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });
    mapRef.current = map;

    /* Dark tile layer */
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution: '© OpenStreetMap contributors © CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    ).addTo(map);

    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  /* Update markers when hotspots change */
  useEffect(() => {
    const map   = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    hotspots.forEach((hs) => {
      if (!hs.latitude || !hs.longitude) return;

      const color  = severityColor(hs.severity);
      const radius = severityRadius(hs.violation_count);

      const circle = L.circleMarker([hs.latitude, hs.longitude], {
        radius,
        fillColor: color,
        color:     color,
        weight:    2,
        opacity:   0.9,
        fillOpacity: 0.55,
      });

      const topViolations = hs.top_violation_types.slice(0, 2).join(', ') || 'N/A';
      const popupHtml = `
        <div style="font-family: Inter, sans-serif; min-width: 200px; background: #0d1424; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px; color: #f1f5f9;">
          <div style="font-weight: 700; font-size: 13px; margin-bottom: 6px; color: ${color};">${hs.location}</div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #94a3b8; font-size: 11px;">Violations</span>
            <span style="font-weight: 600; font-size: 11px;">${hs.violation_count.toLocaleString()}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #94a3b8; font-size: 11px;">Severity</span>
            <span style="font-weight: 600; font-size: 11px; color: ${color};">${hs.severity}</span>
          </div>
          <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.07);">
            <div style="color: #64748b; font-size: 10px; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.05em;">Top Violations</div>
            <div style="font-size: 11px; color: #cbd5e1;">${topViolations}</div>
          </div>
          <div style="margin-top: 4px;">
            <div style="color: #64748b; font-size: 10px; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.05em;">Police Station</div>
            <div style="font-size: 11px; color: #cbd5e1;">${hs.police_station}</div>
          </div>
        </div>`;

      circle.bindPopup(popupHtml, {
        maxWidth: 260,
        className: 'parklytics-popup',
      });
      layer.addLayer(circle);
    });
  }, [hotspots]);

  return (
    <div
      ref={divRef}
      style={{ width: '100%', height: '100%', minHeight: 300, borderRadius: 12, overflow: 'hidden' }}
    />
  );
};

/* ─── Legend ──────────────────────────────────────────────── */
const MapLegend: React.FC = () => (
  <div className="absolute top-3 right-3 z-[1000] glass-card p-3 space-y-2 text-xs">
    {[
      { label: 'Critical (≥500)', color: '#ef4444' },
      { label: 'High (≥200)',     color: '#f97316' },
      { label: 'Medium (≥50)',    color: '#f59e0b' },
      { label: 'Low',             color: '#10b981' },
    ].map(({ label, color }) => (
      <div key={label} className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: color }} />
        <span className="text-slate-400">{label}</span>
      </div>
    ))}
  </div>
);

/* ─── DatasetDashboard ────────────────────────────────────── */
export const DatasetDashboard: React.FC<Props> = ({ summary }) => {
  if (!summary) {
    return (
      <div className="flex-1 flex items-center justify-center animate-fade-in p-8">
        <div className="glass-card p-8 text-center max-w-md w-full">
          <div className="w-16 h-16 rounded-2xl bg-navy-700/50 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-slate-500 animate-pulse" />
          </div>
          <h2 className="text-lg font-bold text-slate-200 mb-2">Dataset Initializing</h2>
          <p className="text-sm text-slate-400">Loading historical police violation records from Bengaluru.</p>
        </div>
      </div>
    );
  }

  /* Build chart data */
  const monthlyTrendData = Object.entries(summary.monthly_trend)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ name: month, violations: count }));

  const violationTypeData = Object.entries(summary.violation_type_distribution)
    .map(([name, value]) => ({ name, value }))
    .slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 animate-fade-in">

      {/* ── Header Cards ─────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 flex items-center gap-4 border-l-4 border-l-sky-400">
          <div className="bg-sky-400/10 p-3 rounded-lg">
            <Map className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Hotspots</p>
            <p className="text-2xl font-bold text-slate-200">{summary.top_locations.length}</p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 border-l-4 border-l-violet-500">
          <div className="bg-violet-500/10 p-3 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Total Violations</p>
            <p className="text-2xl font-bold text-slate-200">{summary.total_violations.toLocaleString()}</p>
          </div>
        </div>

        <div className="glass-card p-4 flex items-center gap-4 border-l-4 border-l-emerald-500">
          <div className="bg-emerald-500/10 p-3 rounded-lg">
            <Calendar className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Date Range</p>
            <p className="text-sm font-bold text-slate-200 mt-1">{summary.date_range}</p>
          </div>
        </div>
      </div>

      {/* ── Bengaluru Map + Pie Chart ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Map — takes 2/3 */}
        <div className="glass-card p-4 lg:col-span-2 flex flex-col">
          <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            Bengaluru Hotspot Map
            <span className="ml-auto text-xs font-normal text-slate-500">
              {summary.top_locations.length} locations
            </span>
          </h3>
          <div className="flex-1 relative rounded-xl overflow-hidden" style={{ minHeight: 340 }}>
            <BengaluruMap hotspots={summary.top_locations} />
            <MapLegend />
          </div>
        </div>

        {/* Pie Chart — takes 1/3 */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-bold text-slate-200 mb-2">Major Violation Types</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={violationTypeData}
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {violationTypeData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend
                  layout="vertical"
                  verticalAlign="middle"
                  align="right"
                  wrapperStyle={{ fontSize: '10px', color: '#cbd5e1' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Monthly Trend ─────────────────────────────────── */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-bold text-slate-200 mb-5">Monthly Violation Trend</h3>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <RechartsTooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', fontSize: '12px' }}
              />
              <Line
                type="monotone"
                dataKey="violations"
                stroke="#8b5cf6"
                strokeWidth={3}
                dot={{ r: 3, fill: '#8b5cf6', strokeWidth: 2 }}
                activeDot={{ r: 5, fill: '#c084fc' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
