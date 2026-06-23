import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Film, Upload, Play, Square, SkipForward, Activity,
  Car, AlertTriangle, Gauge, List, BarChart3, Clock, CheckCircle2
} from 'lucide-react';

interface VehicleDet {
  id: number;
  class: string;
  confidence: number;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  is_parked: boolean;
  parking_violation_type?: string;
  traffic_flow_impact_score?: number;
}

interface FrameResult {
  frameIndex: number;
  timestamp: number;
  totalVehicles: number;
  parked: number;
  moving: number;
  violations: number;
  congestionScore?: number;
  congestionLevel?: string;
  vehicles: VehicleDet[];
}

type AnalysisState = 'idle' | 'ready' | 'analysing' | 'done' | 'error';

const VIOLATION_COLORS: Record<string, string> = {
  NO_PARKING:     '#ef4444',
  DOUBLE_PARKING: '#f97316',
  BLOCKING:       '#fb923c',
  WRONG_SIDE:     '#fbbf24',
  CARRIAGEWAY:    '#ef4444',
  legal:          '#10b981',
};

function drawDetections(
  canvas: HTMLCanvasElement,
  vehicles: VehicleDet[],
  w: number,
  h: number
) {
  canvas.width  = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  vehicles.forEach((v) => {
    const { x1, y1, x2, y2 } = v.bbox;
    const bx = x1, by = y1, bw = x2 - x1, bh = y2 - y1;

    const color = v.parking_violation_type && v.parking_violation_type !== 'legal'
      ? (VIOLATION_COLORS[v.parking_violation_type] ?? '#8b5cf6')
      : v.is_parked ? '#10b981' : '#0ea5e9';

    ctx.strokeStyle = color;
    ctx.lineWidth   = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur  = 8;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.shadowBlur = 0;

    const label = `${v.class} ${(v.confidence * 100).toFixed(0)}%`;
    ctx.font      = 'bold 11px Inter, sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = color;
    ctx.fillRect(bx, by - 18, tw + 8, 18);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, bx + 4, by - 4);
  });
}

const SAMPLE_INTERVAL = 30;

export const LiveMonitor: React.FC = () => {
  const videoRef    = useRef<HTMLVideoElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const captureRef  = useRef<HTMLCanvasElement | null>(null);
  const abortRef    = useRef(false);

  const [file,          setFile]          = useState<File | null>(null);
  const [videoUrl,      setVideoUrl]      = useState<string>('');
  const [state,         setState]         = useState<AnalysisState>('idle');
  const [errorMsg,      setErrorMsg]      = useState('');
  const [progress,      setProgress]      = useState(0);
  const [currentFrame,  setCurrentFrame]  = useState(0);
  const [totalFrames,   setTotalFrames]   = useState(0);
  const [currentResult, setCurrentResult] = useState<FrameResult | null>(null);
  const [frameLog,      setFrameLog]      = useState<FrameResult[]>([]);
  const [elapsed,       setElapsed]       = useState(0);

  const aggregated = frameLog.length > 0
    ? {
        avgVehicles:    +(frameLog.reduce((s, f) => s + f.totalVehicles, 0) / frameLog.length).toFixed(1),
        avgParked:      +(frameLog.reduce((s, f) => s + f.parked, 0) / frameLog.length).toFixed(1),
        totalViolations: frameLog.reduce((s, f) => s + f.violations, 0),
        maxCongestion:  Math.max(...frameLog.map(f => f.congestionScore ?? 0)),
        peakVehicles:   Math.max(...frameLog.map(f => f.totalVehicles)),
      }
    : null;

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(f);
    setFile(f);
    setVideoUrl(url);
    setState('ready');
    setFrameLog([]);
    setCurrentResult(null);
    setProgress(0);
    setCurrentFrame(0);
    setErrorMsg('');
  }, [videoUrl]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (!f || !f.type.startsWith('video/')) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(f);
    setFile(f);
    setVideoUrl(url);
    setState('ready');
    setFrameLog([]);
    setCurrentResult(null);
    setProgress(0);
    setCurrentFrame(0);
    setErrorMsg('');
  }, [videoUrl]);

  const stopAnalysis = useCallback(() => {
    abortRef.current = true;
    setState('done');
  }, []);

  const startAnalysis = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !file) return;

    if (!captureRef.current) {
      captureRef.current = document.createElement('canvas');
    }

    abortRef.current = false;
    setState('analysing');
    setFrameLog([]);
    setCurrentResult(null);
    setProgress(0);
    setElapsed(0);

    await new Promise<void>((res) => {
      if (video.readyState >= 1) { res(); return; }
      video.onloadedmetadata = () => res();
    });

    let duration = video.duration;
    if (!duration || !isFinite(duration)) {
      setErrorMsg('Error: Video duration is unknown or infinite. Try a different format (MP4 recommended).');
      setState('done');
      return;
    }

    const fps        = 25;
    const totalF     = Math.floor(duration * fps);
    const sampleStep = SAMPLE_INTERVAL;
    const frames     = Array.from({ length: Math.ceil(totalF / sampleStep) }, (_, i) => i * sampleStep);

    setTotalFrames(frames.length);

    const startTime = Date.now();
    const elapsedIv = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);

    for (let fi = 0; fi < frames.length; fi++) {
      if (abortRef.current) break;

      const frameIdx = frames[fi];
      const seekTime = frameIdx / fps;
      if (Math.abs(video.currentTime - seekTime) > 0.01) {
        await new Promise<void>((res) => {
          const h = () => { video.removeEventListener('seeked', h); res(); };
          video.addEventListener('seeked', h);
          video.currentTime = seekTime;
        });
      }

      const cap = captureRef.current!;
      cap.width  = video.videoWidth;
      cap.height = video.videoHeight;
      const ctx  = cap.getContext('2d');
      if (!ctx) continue;
      ctx.drawImage(video, 0, 0);

      const blob = await new Promise<Blob | null>((res) => cap.toBlob(res, 'image/jpeg', 0.80));
      if (!blob) continue;

      const formData = new FormData();
      formData.append('file', new File([blob], `frame_${frameIdx}.jpg`, { type: 'image/jpeg' }));

      try {
        const resp = await fetch('/api/analyze', { method: 'POST', body: formData });
        if (!resp.ok) {
          const errText = await resp.text();
          setErrorMsg(`Analysis failed at frame ${frameIdx}: ${resp.status} ${errText}`);
          continue; 
        }
        const data = await resp.json();

        const vehicles: VehicleDet[] = data.detection?.vehicles ?? [];
        const parked    = vehicles.filter(v => v.is_parked).length;
        const moving    = vehicles.filter(v => !v.is_parked).length;
        const violations = vehicles.filter(v => v.parking_violation_type && v.parking_violation_type !== 'legal').length;

        const frameResult: FrameResult = {
          frameIndex:     frameIdx,
          timestamp:      seekTime,
          totalVehicles:  data.detection?.total_vehicles ?? 0,
          parked,
          moving,
          violations,
          congestionScore: data.congestion?.score,
          congestionLevel: data.congestion?.level,
          vehicles,
        };

        setCurrentResult(frameResult);
        setFrameLog(prev => [...prev, frameResult]);
        setCurrentFrame(fi + 1);
        setProgress(Math.round(((fi + 1) / frames.length) * 100));

        if (canvasRef.current) {
          drawDetections(canvasRef.current, vehicles, video.videoWidth, video.videoHeight);
        }
      } catch (err: any) {
        setErrorMsg(`Exception at frame ${frames[fi]}: ${err.message}`);
        continue;
      }
    }

    clearInterval(elapsedIv);
    setState(abortRef.current ? 'done' : 'done');
  }, [file]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const formatSeek = (s: number) => `${s.toFixed(1)}s`;

  return (
    <div className="flex-1 flex flex-col overflow-hidden animate-fade-in">
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col gap-4 p-4 min-w-0 overflow-y-auto">

          {(state === 'idle' || state === 'ready') && (
            <div
              className={`upload-zone flex flex-col items-center justify-center min-h-[260px] gap-5 p-10
                ${state === 'ready' ? 'border-violet-500 bg-violet-500/5' : ''}`}
              onDragOver={e => e.preventDefault()}
              onDrop={handleDrop}
              id="video-drop-zone"
            >
              {state === 'idle' ? (
                <>
                  <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                    <Film className="w-10 h-10 text-slate-500" />
                  </div>
                  <div className="text-center">
                    <p className="text-slate-300 font-semibold mb-1">Drop your traffic video here</p>
                    <p className="text-xs text-slate-600">MP4, MOV, AVI, MKV — any resolution</p>
                  </div>
                  <label
                    htmlFor="video-file-input"
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-emerald-500
                               text-white text-sm font-bold cursor-pointer hover:shadow-[0_0_20px_rgba(124,58,237,0.4)] transition-all"
                    id="video-upload-label"
                  >
                    <Upload className="w-4 h-4" />
                    Choose Video File
                  </label>
                  <input
                    id="video-file-input"
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                  <div className="text-center">
                    <p className="text-emerald-400 font-semibold mb-1">{file?.name}</p>
                    <p className="text-xs text-slate-500">{((file?.size ?? 0) / 1024 / 1024).toFixed(1)} MB · Ready to analyse</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      id="video-start-btn"
                      onClick={startAnalysis}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-emerald-500
                                 text-white text-sm font-bold hover:shadow-[0_0_20px_rgba(124,58,237,0.4)] transition-all"
                    >
                      <Play className="w-4 h-4" />
                      Start Analysis
                    </button>
                    <label
                      htmlFor="video-file-input-2"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-slate-400
                                 text-sm font-semibold cursor-pointer hover:border-white/20 hover:text-slate-200 transition-all"
                    >
                      <Upload className="w-4 h-4" />
                      Change File
                    </label>
                    <input
                      id="video-file-input-2"
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {state !== 'idle' && (
            <div className="glass-card overflow-hidden relative" style={{ minHeight: 300, display: (state === 'analysing' || state === 'done') ? 'block' : 'none' }}>
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full object-contain bg-black"
                style={{ maxHeight: 400, display: 'block' }}
                muted
                playsInline
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                style={{ maxHeight: 400 }}
              />

              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {state === 'analysing' ? (
                    <button
                      id="video-stop-btn"
                      onClick={stopAnalysis}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-sm font-bold transition-all"
                    >
                      <Square className="w-4 h-4" />
                      Stop
                    </button>
                  ) : (
                    <button
                      id="video-restart-btn"
                      onClick={() => { setState('ready'); setFrameLog([]); setProgress(0); }}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600/90 hover:bg-violet-500 text-white text-sm font-bold transition-all"
                    >
                      <SkipForward className="w-4 h-4" />
                      New Video
                    </button>
                  )}
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="font-mono">{formatTime(elapsed)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  {state === 'analysing' && (
                    <span className="flex items-center gap-1.5 text-violet-400 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                      Analysing frame {currentFrame}/{totalFrames}
                    </span>
                  )}
                  {state === 'done' && (
                    <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Analysis Complete
                    </span>
                  )}
                  {currentResult && (
                    <span className="text-slate-500 font-mono">
                      @ {formatSeek(currentResult.timestamp)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {(state === 'analysing' || state === 'done') && (
            <div className="glass-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Progress</span>
                <span className="text-xs font-mono text-violet-400">{progress}%</span>
              </div>
              <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-600 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {aggregated && state === 'done' && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-violet-400" />
                Video Analysis Summary
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'Avg Vehicles / Frame', value: aggregated.avgVehicles, color: 'text-sky-400' },
                  { label: 'Avg Parked / Frame',   value: aggregated.avgParked,   color: 'text-emerald-400' },
                  { label: 'Total Violations',     value: aggregated.totalViolations, color: 'text-rose-400' },
                  { label: 'Peak Vehicles',        value: aggregated.peakVehicles, color: 'text-amber-400' },
                  { label: 'Max Congestion Score', value: aggregated.maxCongestion, color: 'text-violet-400' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="text-center">
                    <div className={`text-2xl font-black font-mono ${color} mb-1`}>{value}</div>
                    <div className="text-xs text-slate-500 leading-tight">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="glass-card p-4 border border-rose-500/30 bg-rose-500/5">
              <p className="text-sm text-rose-400 font-semibold">{errorMsg}</p>
            </div>
          )}
        </div>

        <div className="w-72 flex flex-col gap-3 p-4 border-l border-white/5 overflow-y-auto">
          <div className="glass-card p-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-violet-400" />
              Current Frame
            </h3>
            <div className="space-y-3">
              {[
                { icon: Car,           label: 'Total Vehicles',  value: currentResult?.totalVehicles ?? 0, color: 'text-sky-400' },
                { icon: Car,           label: 'Parked',          value: currentResult?.parked ?? 0,        color: 'text-emerald-400' },
                { icon: Activity,      label: 'Moving',          value: currentResult?.moving ?? 0,        color: 'text-violet-400' },
                { icon: AlertTriangle, label: 'Violations',      value: currentResult?.violations ?? 0,    color: 'text-rose-400' },
                { icon: Gauge,         label: 'Congestion Score', value: currentResult?.congestionScore ?? 0, color: 'text-amber-400' },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                    {label}
                  </div>
                  <span className={`text-sm font-bold font-mono ${color}`}>{value}</span>
                </div>
              ))}
              {currentResult?.congestionLevel && (
                <div className="mt-2 pt-2 border-t border-white/5 text-xs text-slate-500 flex justify-between">
                  <span>Level</span>
                  <span className="text-amber-400 font-semibold">{currentResult.congestionLevel}</span>
                </div>
              )}
            </div>
          </div>

          <div className="glass-card p-4 flex-1 flex flex-col min-h-0">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-3 flex items-center gap-2">
              <List className="w-3.5 h-3.5 text-emerald-400" />
              Frame Log
            </h3>
            {frameLog.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-600">
                No frames analysed yet
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {[...frameLog].reverse().map((fr, i) => (
                  <div
                    key={i}
                    className="text-xs border border-white/5 rounded-lg p-2 bg-white/[0.03] hover:bg-white/[0.06] transition-colors"
                  >
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-500 font-mono">#{fr.frameIndex}</span>
                      <span className="text-slate-600 font-mono">{formatSeek(fr.timestamp)}</span>
                    </div>
                    <div className="flex gap-3 text-[10px]">
                      <span className="text-sky-400">{fr.totalVehicles}V</span>
                      <span className="text-emerald-400">{fr.parked}P</span>
                      <span className="text-rose-400">{fr.violations} viol</span>
                      {fr.congestionScore !== undefined && (
                        <span className="text-amber-400">C:{fr.congestionScore}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-3 text-xs text-slate-500">
            <p className="font-semibold text-slate-400 mb-1">How it works</p>
            <p className="leading-relaxed">
              Every {SAMPLE_INTERVAL} frames a snapshot is sent to the AI pipeline for full detection, parking analysis, and congestion scoring.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
