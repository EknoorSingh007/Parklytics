import React, { useState } from 'react';
import { Header } from './components/layout/Header';
import { LeftPanel } from './components/layout/LeftPanel';
import { MainSection } from './components/layout/MainSection';
import { RightPanel } from './components/layout/RightPanel';
import { BottomSection } from './components/layout/BottomSection';
import { DatasetDashboard } from './components/analytics/DatasetDashboard';
import { LiveMonitor } from './components/live/LiveMonitor';
import { LandingPage } from './pages/LandingPage';
import { ErrorMessage } from './components/common/ErrorMessage';
import { useAnalysis } from './hooks/useAnalysis';

type AppView = 'home' | 'dashboard';
type DashTab = 'live' | 'analytics' | 'live-monitor';

const App: React.FC = () => {
  const {
    status,
    result,
    error,
    samples,
    health,
    history,
    datasetSummary,
    uploadAndAnalyze,
    analyzeFromSample,
    reset,
  } = useAnalysis();

  const [appView,   setAppView]   = useState<AppView>('home');
  const [activeTab, setActiveTab] = useState<DashTab>('live');

  const isProcessing = status === 'uploading' || status === 'analyzing';

  /* ── Landing page ─────────────────────────────────────── */
  if (appView === 'home') {
    return (
      <LandingPage onEnter={() => setAppView('dashboard')} />
    );
  }

  /* ── Dashboard ────────────────────────────────────────── */
  return (
    <div className="min-h-screen flex flex-col animate-fade-in">
      {/* Header */}
      <Header
        health={health}
        result={result}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogoClick={() => setAppView('home')}
      />

      {/* Error banner */}
      {error && (
        <div className="px-4 pt-3 animate-fade-in">
          <ErrorMessage message={error} onRetry={reset} />
        </div>
      )}

      {/* Main content area */}
      {activeTab === 'live' ? (
        <>
          <div className="flex-1 flex overflow-hidden animate-fade-in">
            {/* Left — Upload & Samples */}
            <LeftPanel
              samples={samples}
              onFileSelect={uploadAndAnalyze}
              onSampleSelect={analyzeFromSample}
              disabled={isProcessing}
            />

            {/* Center — Image Viewer */}
            <MainSection status={status} result={result} />

            {/* Right — Metrics */}
            <RightPanel result={result} />
          </div>

          {/* Bottom — Charts */}
          <BottomSection result={result} history={history} />
        </>
      ) : activeTab === 'analytics' ? (
        <div className="animate-fade-in flex-1 flex overflow-hidden">
          <DatasetDashboard summary={datasetSummary} />
        </div>
      ) : (
        /* Live Monitor tab */
        <div className="animate-fade-in flex-1 flex overflow-hidden">
          <LiveMonitor />
        </div>
      )}
    </div>
  );
};

export default App;
