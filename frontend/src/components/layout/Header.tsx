import React from 'react';
import { Activity, Wifi, WifiOff, Download, Camera, Database, Video } from 'lucide-react';
import type { HealthResponse, AnalysisResponse } from '../../types';
import { getExportUrl } from '../../api/client';
import { timeAgo } from '../../utils/formatters';

type DashTab = 'live' | 'analytics' | 'live-monitor';

interface Props {
  health: HealthResponse | null;
  result: AnalysisResponse | null;
  activeTab: DashTab;
  onTabChange: (tab: DashTab) => void;
  onLogoClick?: () => void;
}

/* ─── Inline Parklytics SVG Logo ─────────────────────────── */
const ParklyticsMark: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Parklytics logo"
  >
    <defs>
      <linearGradient id="hdr-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%"   stopColor="#1c0a45" />
        <stop offset="100%" stopColor="#052e25" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="url(#hdr-bg)" />
    <rect x="27" y="5" width="10" height="54" rx="3" fill="rgba(255,255,255,0.05)" />
    <rect x="31" y="9"  width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="20" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="31" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="42" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="4"  y="9"  width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)"  stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="4"  y="26" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)"  stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="4"  y="43" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)"  stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="39" y="9"  width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)"  stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="39" y="26" width="21" height="12" rx="2.5" fill="rgba(239,68,68,0.13)"   stroke="#ef4444" strokeWidth="1.5" />
    <rect x="43" y="28.5" width="13" height="7" rx="2" fill="#ef4444" opacity="0.92" />
    <rect x="39" y="43" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)"  stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <circle cx="49.5" cy="32" r="8"  stroke="#ef4444" strokeWidth="1.3" fill="none" opacity="0.55" />
    <circle cx="49.5" cy="32" r="13" stroke="#ef4444" strokeWidth="0.7" fill="none" opacity="0.28" />
    <circle cx="49.5" cy="32" r="2.5" fill="#ef4444" opacity="0.95" />
  </svg>
);

/* ─── Tab config ─────────────────────────────────────────── */
const TABS: { key: DashTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'live',         label: 'Live Camera',    icon: ({ className }) => <Camera  className={className} /> },
  { key: 'analytics',   label: 'City Analytics',  icon: ({ className }) => <Database className={className} /> },
  { key: 'live-monitor', label: 'Video Analysis', icon: ({ className }) => <Video    className={className} /> },
];

const TAB_ACTIVE_STYLE: Record<DashTab, string> = {
  'live':         'bg-accent-blue/20 text-accent-cyan shadow-[0_0_10px_rgba(6,182,212,0.2)]',
  'analytics':    'bg-accent-purple/20 text-accent-purple shadow-[0_0_10px_rgba(168,85,247,0.2)]',
  'live-monitor': 'bg-rose-500/20 text-rose-400 shadow-[0_0_10px_rgba(239,68,68,0.2)]',
};

/* ─── Header ─────────────────────────────────────────────── */
export const Header: React.FC<Props> = ({ health, result, activeTab, onTabChange, onLogoClick }) => {
  const isOnline = health?.status === 'online';

  return (
    <header className="glass-card-elevated border-b border-white/[0.06] px-6 py-3 flex items-center justify-between shadow-2xl relative z-10">
      {/* Brand — clickable to return to landing */}
      <button
        id="header-logo-btn"
        onClick={onLogoClick}
        className="flex items-center gap-3 hover-lift cursor-pointer group"
        aria-label="Return to home"
      >
        <div className="relative">
          <ParklyticsMark size={38} />
          {/* Online dot */}
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#0d1424] flex items-center justify-center">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                isOnline
                  ? 'bg-emerald-400 drop-shadow-[0_0_5px_rgba(16,185,129,0.8)] animate-pulse'
                  : 'bg-rose-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]'
              }`}
            />
          </div>
        </div>
        <div>
          <h1 className="text-base font-black bg-gradient-to-r from-violet-400 via-emerald-400 to-sky-400 bg-clip-text text-transparent leading-tight drop-shadow-[0_2px_10px_rgba(124,58,237,0.4)] group-hover:drop-shadow-[0_2px_18px_rgba(124,58,237,0.7)] transition-all">
            Parklytics
          </h1>
          <p className="text-[9px] text-slate-500 font-bold tracking-[0.12em] uppercase">
            Parking Intelligence Platform
          </p>
        </div>
      </button>

      {/* Tab toggle */}
      <div className="flex bg-navy-900/50 p-1 rounded-lg border border-white/5 gap-0.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            id={`header-tab-${key}`}
            onClick={() => onTabChange(key)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeTab === key ? TAB_ACTIVE_STYLE[key] : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Status section */}
      <div className="flex items-center gap-5">
        {/* Connection */}
        <div className="flex items-center gap-2 text-xs">
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span className={isOnline ? 'text-emerald-400' : 'text-rose-400'}>
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* Model status */}
        {health && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Activity className="w-3.5 h-3.5" />
            <span>YOLO {health.model_loaded ? '✓' : '✗'}</span>
          </div>
        )}

        {/* Last analysis */}
        {result && (
          <div className="flex items-center gap-4">
            <div className="text-xs text-slate-500">
              Last: <span className="text-slate-400">{timeAgo(result.timestamp)}</span>
            </div>
            <a
              href={getExportUrl(result.id)}
              download
              className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 transition-colors bg-sky-400/10 px-2 py-1 rounded"
              title="Export JSON Report"
              id="header-export-btn"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </a>
          </div>
        )}
      </div>
    </header>
  );
};
