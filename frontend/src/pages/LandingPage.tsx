import React, { useEffect, useRef } from 'react';
import {
  Camera, BarChart3, Shield, MapPin, Film,
  ArrowRight, Zap, Eye, TrendingUp, AlertCircle
} from 'lucide-react';

interface Props {
  onEnter: () => void;
}

const ParklyticsSVG: React.FC<{ size?: number; className?: string }> = ({
  size = 72,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <defs>
      <linearGradient id="lp-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1c0a45" />
        <stop offset="100%" stopColor="#052e25" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="14" fill="url(#lp-bg)" />
    <rect x="27" y="5" width="10" height="54" rx="3" fill="rgba(255,255,255,0.05)" />
    <rect x="31" y="9" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="20" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="31" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="31" y="42" width="2" height="6" rx="1" fill="rgba(255,255,255,0.22)" />
    <rect x="4" y="9" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="4" y="26" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="4" y="43" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="39" y="9" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <rect x="39" y="26" width="21" height="12" rx="2.5" fill="rgba(239,68,68,0.13)" stroke="#ef4444" strokeWidth="1.5" />
    <rect x="43" y="28.5" width="13" height="7" rx="2" fill="#ef4444" opacity="0.92" />
    <rect x="39" y="43" width="21" height="12" rx="2.5" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
    <circle cx="49.5" cy="32" r="8" stroke="#ef4444" strokeWidth="1.3" fill="none" opacity="0.55" />
    <circle cx="49.5" cy="32" r="13" stroke="#ef4444" strokeWidth="0.7" fill="none" opacity="0.28" />
    <circle cx="49.5" cy="32" r="2.5" fill="#ef4444" opacity="0.95" />
  </svg>
);

const FEATURES = [
  {
    icon: Camera,
    color: 'from-violet-500/20 to-violet-500/5',
    accent: 'text-violet-400',
    border: 'hover:border-violet-500/50',
    title: 'AI Detection',
    desc: 'YOLOv8-powered vehicle detection with parking violation classification and confidence scoring.',
  },
  {
    icon: TrendingUp,
    color: 'from-sky-500/20 to-sky-500/5',
    accent: 'text-sky-400',
    border: 'hover:border-sky-500/50',
    title: 'Congestion Scoring',
    desc: 'Multi-factor congestion analysis measuring carriageway blockage, lane reduction, and traffic pressure.',
  },
  {
    icon: Shield,
    color: 'from-emerald-500/20 to-emerald-500/5',
    accent: 'text-emerald-400',
    border: 'hover:border-emerald-500/50',
    title: 'Enforcement AI',
    desc: 'Priority-ranked enforcement targets with recommended actions for traffic authorities.',
  },
  {
    icon: MapPin,
    color: 'from-rose-500/20 to-rose-500/5',
    accent: 'text-rose-400',
    border: 'hover:border-rose-500/50',
    title: 'City Analytics',
    desc: 'Live Bengaluru hotspot map with 50K+ historical records, severity heatmaps, and trend analysis.',
  },
  {
    icon: Film,
    color: 'from-amber-500/20 to-amber-500/5',
    accent: 'text-amber-400',
    border: 'hover:border-amber-500/50',
    title: 'Video Analysis',
    desc: 'Upload traffic video footage for frame-by-frame AI analysis with aggregated violation statistics.',
  },
];

const AnimatedCounter: React.FC<{ target: number; suffix?: string; prefix?: string }> = ({
  target,
  suffix = '',
  prefix = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasRun.current) {
          hasRun.current = true;
          const duration = 1800;
          const start = performance.now();
          const step = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4);
            el.textContent = prefix + Math.floor(ease * target).toLocaleString() + suffix;
            if (progress < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, suffix, prefix]);

  return <span ref={ref}>{prefix}0{suffix}</span>;
};

export const LandingPage: React.FC<Props> = ({ onEnter }) => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden" id="landing-page">
      <section className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="radar-ring" style={{ width: 340, height: 340, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
          <div className="radar-ring radar-ring-2" style={{ width: 500, height: 500, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
          <div className="radar-ring radar-ring-3" style={{ width: 680, height: 680, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
        </div>

        <div className="pointer-events-none absolute inset-0 z-0">
          <div className="absolute rounded-full blur-3xl opacity-25" style={{ width: 600, height: 600, top: '10%', left: '10%', background: 'radial-gradient(circle, #7c3aed 0%, transparent 70%)' }} />
          <div className="absolute rounded-full blur-3xl opacity-20" style={{ width: 500, height: 500, bottom: '10%', right: '10%', background: 'radial-gradient(circle, #059669 0%, transparent 70%)' }} />
          <div className="absolute rounded-full blur-3xl opacity-15" style={{ width: 400, height: 400, top: '50%', right: '20%', background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 mb-8 logo-float">
          <div className="relative inline-block">
            <ParklyticsSVG size={96} className="drop-shadow-[0_0_40px_rgba(124,58,237,0.6)]" />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-[#060913] animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          </div>
        </div>

        <h1 className="relative z-10 text-7xl md:text-8xl font-black tracking-tighter leading-none mb-4 reveal">
          <span className="bg-gradient-to-r from-violet-400 via-emerald-400 to-sky-400 bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(124,58,237,0.5)]">
            Parklytics
          </span>
        </h1>

        <p className="relative z-10 text-xl md:text-2xl font-semibold text-slate-300 mb-3 reveal reveal-delay-1">
          Parking Intelligence Platform
        </p>
        <p className="relative z-10 text-sm md:text-base text-slate-500 max-w-lg mb-10 reveal reveal-delay-2">
          AI-powered detection, real-time congestion scoring, and city-wide enforcement analytics — built for Bengaluru traffic authorities.
        </p>

        <div className="relative z-10 flex flex-col sm:flex-row gap-4 items-center reveal reveal-delay-3">
          <button
            id="landing-open-dashboard-btn"
            onClick={onEnter}
            className="group relative flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-base
                       bg-gradient-to-r from-violet-600 to-emerald-500
                       hover:from-violet-500 hover:to-emerald-400
                       shadow-[0_0_30px_rgba(124,58,237,0.4)] hover:shadow-[0_0_50px_rgba(124,58,237,0.6)]
                       transition-all duration-300 text-white overflow-hidden"
          >
            <span className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl" />
            <Zap className="w-5 h-5" />
            Open Dashboard
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          <a
            href="#features"
            id="landing-explore-link"
            className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold
                       text-slate-400 border border-white/10 hover:border-violet-500/50
                       hover:text-slate-200 hover:bg-white/5 transition-all duration-300"
          >
            <Eye className="w-4 h-4" />
            Explore Features
          </a>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-600 animate-bounce">
          <div className="w-px h-10 bg-gradient-to-b from-transparent to-slate-600 rounded-full" />
        </div>
      </section>

      <section className="py-12 border-y border-white/5 bg-[#0d1424]/60 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { value: 50000, suffix: '+', label: 'Violation Records' },
            { value: 5, suffix: '', label: 'Violation Classes' },
            { value: 50, suffix: '', label: 'Hotspot Zones' },
            { value: 98, suffix: '%', label: 'AI Accuracy' },
          ].map((stat, i) => (
            <div key={i} className={`reveal reveal-delay-${i + 1}`}>
              <div className="text-4xl font-black bg-gradient-to-r from-violet-400 to-emerald-400 bg-clip-text text-transparent mb-1">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-xs uppercase tracking-[0.2em] text-violet-400 font-bold mb-3 reveal">Capabilities</p>
          <h2 className="text-4xl md:text-5xl font-black text-slate-100 mb-4 reveal reveal-delay-1">
            Every Tool You Need
          </h2>
          <p className="text-slate-500 text-base max-w-xl mx-auto reveal reveal-delay-2">
            From image upload to video analysis — Parklytics covers the full enforcement lifecycle.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={i}
                className={`feature-card ${feat.border} bg-gradient-to-br ${feat.color} border border-white/10 reveal reveal-delay-${Math.min(i + 1, 6)}`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 bg-gradient-to-br ${feat.color} border border-white/10`}>
                  <Icon className={`w-6 h-6 ${feat.accent}`} />
                </div>
                <h3 className={`text-lg font-bold ${feat.accent} mb-2`}>{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}

          <div
            className="feature-card col-span-1 sm:col-span-2 lg:col-span-1 hover:border-violet-500/50 reveal reveal-delay-6
                       flex flex-col items-center justify-center text-center cursor-pointer group"
            onClick={onEnter}
            id="landing-feature-cta-card"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-emerald-500 flex items-center justify-center mb-4
                            shadow-[0_0_30px_rgba(124,58,237,0.3)] group-hover:shadow-[0_0_50px_rgba(124,58,237,0.5)] transition-all duration-300">
              <ArrowRight className="w-7 h-7 text-white group-hover:translate-x-1 transition-transform" />
            </div>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Launch Dashboard</h3>
            <p className="text-sm text-slate-500">Start analysing parking violations now</p>
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-[#0d1424]/40 backdrop-blur-sm border-y border-white/5">
        <div className="max-w-4xl mx-auto text-center mb-14">
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-bold mb-3 reveal">Workflow</p>
          <h2 className="text-4xl font-black text-slate-100 mb-4 reveal reveal-delay-1">How It Works</h2>
        </div>
        <div className="max-w-3xl mx-auto flex flex-col md:flex-row gap-0 items-stretch">
          {[
            {
              step: '01',
              icon: Camera,
              title: 'Capture / Upload',
              desc: 'Upload a parking scene image or traffic video, or use a sample image',
              color: 'text-violet-400',
            },
            {
              step: '02',
              icon: AlertCircle,
              title: 'AI Analysis',
              desc: 'YOLOv8 detects vehicles, classifies violations, scores congestion',
              color: 'text-sky-400',
            },
            {
              step: '03',
              icon: BarChart3,
              title: 'Actionable Report',
              desc: 'Ranked enforcement targets, heatmaps, and exportable JSON',
              color: 'text-emerald-400',
            },
          ].map((step, i, arr) => {
            const Icon = step.icon;
            return (
              <React.Fragment key={i}>
                <div className={`flex-1 flex flex-col items-center text-center px-8 py-8 glass-card mx-2 reveal reveal-delay-${i + 1}`}>
                  <span className="text-5xl font-black text-white/5 mb-4 leading-none">{step.step}</span>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-white/5 border border-white/10">
                    <Icon className={`w-6 h-6 ${step.color}`} />
                  </div>
                  <h3 className={`text-base font-bold ${step.color} mb-2`}>{step.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
                {i < arr.length - 1 && (
                  <div className="hidden md:flex items-center text-slate-700 text-xl px-1">›</div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      <footer className="py-10 px-6 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <ParklyticsSVG size={28} />
          <span className="text-sm font-bold bg-gradient-to-r from-violet-400 to-emerald-400 bg-clip-text text-transparent">
            Parklytics
          </span>
        </div>
        <p className="text-xs text-slate-600">
          © {new Date().getFullYear()} Parklytics — Parking Intelligence Platform. Built for Flipkart GridLock 2.0.
        </p>
      </footer>
    </div>
  );
};
