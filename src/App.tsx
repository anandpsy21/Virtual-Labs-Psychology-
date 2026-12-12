import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { ExperimentSession, NavModuleId, Participant, RemoteSyncSettings } from './types/lab';
import {
  loadActiveParticipantId,
  loadParticipants,
  loadSessions,
  loadSyncSettings,
  pushSessionsToRemoteEndpoint,
  saveActiveParticipantId,
  saveParticipants,
  saveSessions,
  saveSyncSettings,
} from './utils/storage';
import { LabSidebar, NAV_ITEMS } from './components/LabSidebar';
import { DashboardView } from './components/DashboardView';
import {
  AboutLabModule,
  InstructionsModule,
  ObjectivesModule,
  TheoryModule,
} from './components/AcademicModules';
import { ParticipantManagerView } from './components/ParticipantManagerView';
import { ReactionExperimentRunner } from './components/ReactionExperimentRunner';
import { StroopExperimentView } from './components/StroopExperimentView';
import { StatisticsView } from './components/StatisticsView';
import { ComparisonView } from './components/ComparisonView';
import { HistoryView } from './components/HistoryView';
import { ReportView } from './components/ReportView';
import { SettingsView } from './components/SettingsView';

export function App() {
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [participants, setParticipants] = useState<Participant[]>(() => loadParticipants());
  const [sessions, setSessions] = useState<ExperimentSession[]>(() => loadSessions());
  const [activeParticipantId, setActiveParticipantId] = useState<string | null>(() =>
    loadActiveParticipantId()
  );
  const [syncSettings, setSyncSettings] = useState<RemoteSyncSettings>(() => loadSyncSettings());
  const [reportSessionId, setReportSessionId] = useState<string | null>(null);

  useEffect(() => {
    saveParticipants(participants);
  }, [participants]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveActiveParticipantId(activeParticipantId);
  }, [activeParticipantId]);

  useEffect(() => {
    saveSyncSettings(syncSettings);
  }, [syncSettings]);

  const activeParticipant = useMemo(() => {
    if (!activeParticipantId) return null;
    return participants.find((p) => p.id === activeParticipantId) || null;
  }, [participants, activeParticipantId]);

  const handleAddParticipant = useCallback((p: Participant) => {
    setParticipants((prev) => [p, ...prev]);
  }, []);

  const handleUpdateParticipant = useCallback(
    (originalId: string, updated: Participant) => {
      setParticipants((prev) =>
        prev.map((p) => (p.id === originalId ? updated : p))
      );
      if (originalId !== updated.id) {
        setSessions((prev) =>
          prev.map((s) =>
            s.participantId === originalId
              ? { ...s, participantId: updated.id, participantLabel: updated.label }
              : s
          )
        );
        if (activeParticipantId === originalId) {
          setActiveParticipantId(updated.id);
        }
      } else {
        setSessions((prev) =>
          prev.map((s) =>
            s.participantId === originalId
              ? { ...s, participantLabel: updated.label }
              : s
          )
        );
      }
    },
    [activeParticipantId]
  );

  const handleDeleteParticipant = useCallback(
    (id: string) => {
      setParticipants((prev) => prev.filter((p) => p.id !== id));
      if (activeParticipantId === id) {
        setActiveParticipantId(null);
      }
    },
    [activeParticipantId]
  );

  const handleSessionComplete = useCallback(
    (newSession: ExperimentSession) => {
      setSessions((prev) => {
        if (prev.some((s) => s.sessionId === newSession.sessionId)) {
          return prev;
        }
        const nextSessions = [newSession, ...prev];

        if (syncSettings.enabled && syncSettings.autoSyncOnComplete && syncSettings.endpointUrl) {
          pushSessionsToRemoteEndpoint(syncSettings, nextSessions, participants).then((res) => {
            setSyncSettings((curr) => ({
              ...curr,
              lastSyncAt: new Date().toISOString(),
              lastSyncStatus: res.statusText,
            }));
          });
        }

        return nextSessions;
      });
    },
    [syncSettings, participants]
  );

  const handleDeleteSession = useCallback(
    (sessionId: string) => {
      setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      if (reportSessionId === sessionId) {
        setReportSessionId(null);
      }
    },
    [reportSessionId]
  );

  const handleClearAllSessions = useCallback(() => {
    setSessions([]);
    setReportSessionId(null);
  }, []);

  const handleOpenSessionReport = useCallback((sessionId: string) => {
    setReportSessionId(sessionId);
    setActiveModule('reports');
  }, []);

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeModule)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <LabSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        activeParticipant={activeParticipant}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Institutional Ribbon */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-8 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                B.N. Mandal University, Madhepura · {currentNavLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs shrink-0">
            {activeParticipant ? (
              <button
                type="button"
                onClick={() => setActiveModule('participants')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono font-medium text-navy-900 hover:bg-slate-100 whitespace-nowrap"
              >
                Participant: {activeParticipant.id}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveModule('participants')}
                className="rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 font-medium text-violet-800 hover:bg-violet-100 whitespace-nowrap"
              >
                Select Participant
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
          <div className="mx-auto max-w-6xl">
            {activeModule === 'dashboard' && (
              <DashboardView
                participants={participants}
                sessions={sessions}
                activeParticipant={activeParticipant}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'theory' && (
              <TheoryModule onNavigate={setActiveModule} />
            )}

            {activeModule === 'objectives' && (
              <ObjectivesModule onNavigate={setActiveModule} />
            )}

            {activeModule === 'instructions' && (
              <InstructionsModule onNavigate={setActiveModule} />
            )}

            {activeModule === 'participants' && (
              <ParticipantManagerView
                participants={participants}
                sessions={sessions}
                activeParticipantId={activeParticipantId}
                onAddParticipant={handleAddParticipant}
                onUpdateParticipant={handleUpdateParticipant}
                onDeleteParticipant={handleDeleteParticipant}
                onSelectParticipant={setActiveParticipantId}
                onViewReport={handleOpenSessionReport}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'visual-experiment' && (
              <ReactionExperimentRunner
                mode="visual"
                participants={participants}
                activeParticipant={activeParticipant}
                onSelectParticipant={setActiveParticipantId}
                onSessionComplete={handleSessionComplete}
                onOpenSessionReport={handleOpenSessionReport}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'auditory-experiment' && (
              <ReactionExperimentRunner
                mode="auditory"
                participants={participants}
                activeParticipant={activeParticipant}
                onSelectParticipant={setActiveParticipantId}
                onSessionComplete={handleSessionComplete}
                onOpenSessionReport={handleOpenSessionReport}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'stroop-experiment' && (
              <StroopExperimentView
                participants={participants}
                activeParticipant={activeParticipant}
                onSelectParticipant={setActiveParticipantId}
                onSessionComplete={handleSessionComplete}
                onOpenSessionReport={handleOpenSessionReport}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'statistics' && (
              <StatisticsView
                participants={participants}
                sessions={sessions}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'comparison' && (
              <ComparisonView
                participants={participants}
                sessions={sessions}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'history' && (
              <HistoryView
                participants={participants}
                sessions={sessions}
                onViewReport={handleOpenSessionReport}
                onDeleteSession={handleDeleteSession}
                onClearAllSessions={handleClearAllSessions}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'reports' && (
              <ReportView
                sessions={sessions}
                participants={participants}
                initialSessionId={reportSessionId}
                onNavigate={setActiveModule}
              />
            )}

            {activeModule === 'settings' && (
              <SettingsView
                settings={syncSettings}
                sessions={sessions}
                participants={participants}
                onSaveSettings={setSyncSettings}
              />
            )}

            {activeModule === 'about' && <AboutLabModule />}
          </div>
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-4 sm:px-8 py-4 text-xs text-slate-500">
          <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2">
            <span>
              Virtual Psychology Laboratory – University Department of Psychology, B.N. Mandal
              University, Madhepura, Bihar, India
            </span>
            <span>Educational Experimental Software · Not a Clinical Diagnostic Tool</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
