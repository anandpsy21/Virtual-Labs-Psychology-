import React, { useMemo, useState } from 'react';
import { Search, Trash2, FileText, Download } from 'lucide-react';
import { ExperimentSession, ExperimentType, NavModuleId, Participant } from '../types/lab';
import { calculateSessionStatistics, formatMs } from '../utils/statistics';
import { exportAllSessionsCsv, exportAllSessionsJson } from '../utils/storage';

interface HistoryViewProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  onViewReport: (sessionId: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAllSessions: () => void;
  onNavigate: (module: NavModuleId) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  participants,
  sessions,
  onViewReport,
  onDeleteSession,
  onClearAllSessions,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [participantFilter, setParticipantFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ExperimentType>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (participantFilter !== 'ALL' && s.participantId !== participantFilter) return false;
      if (typeFilter !== 'ALL' && s.experimentType !== typeFilter) return false;
      if (dateFilter) {
        const sessionDate = new Date(s.completedAt).toISOString().slice(0, 10);
        if (sessionDate !== dateFilter) return false;
      }
      if (q) {
        const matchesId = s.sessionId.toLowerCase().includes(q);
        const matchesParticipant = s.participantId.toLowerCase().includes(q);
        const matchesLabel = (s.participantLabel || '').toLowerCase().includes(q);
        if (!matchesId && !matchesParticipant && !matchesLabel) return false;
      }
      return true;
    });
  }, [sessions, participantFilter, typeFilter, dateFilter, searchQuery]);

  const formatTypeLabel = (type: ExperimentType) => {
    if (type === 'visual') return 'Visual';
    if (type === 'auditory') return 'Auditory';
    return 'Stroop Effect';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Local Session Log
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            Experiment History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, inspect reports, export CSV or JSON, or manage locally persisted
            sessions.
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportAllSessionsCsv(sessions)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export All CSV
            </button>

            <button
              type="button"
              onClick={() => exportAllSessionsJson(sessions, participants)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export All JSON
            </button>

            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllSessions();
                    setConfirmClearAll(false);
                  }}
                  className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Delete All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              aria-label="Search sessions"
              placeholder="Search Session or Participant ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs text-navy-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by participant"
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="ALL">All Participants</option>
            {participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
                {p.label ? ` — ${p.label}` : ''}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by experiment type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | ExperimentType)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-navy-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="ALL">All Experiment Types</option>
            <option value="visual">Visual Reaction Time</option>
            <option value="auditory">Auditory Reaction Time</option>
            <option value="stroop">Stroop Color-Word Interference</option>
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-navy-900 focus:border-violet-600 focus:outline-none"
            />
            {(searchQuery || participantFilter !== 'ALL' || typeFilter !== 'ALL' || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setParticipantFilter('ALL');
                  setTypeFilter('ALL');
                  setDateFilter('');
                }}
                className="text-xs font-medium text-violet-700 hover:underline whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sessions Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {sessions.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-navy-900">No Completed Sessions Found</p>
            <p className="mt-1 text-xs text-slate-600">
              Completed Visual, Auditory, and Stroop experiments appear here automatically and
              persist across page refreshes.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('visual-experiment')}
                className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Run Visual Experiment
              </button>
            </div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No sessions match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Session ID</th>
                  <th className="px-4 py-3 font-semibold">Participant ID</th>
                  <th className="px-4 py-3 font-semibold">Experiment Type</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Mean RT</th>
                  <th className="px-4 py-3 font-semibold text-right">Valid Trials</th>
                  <th className="px-4 py-3 font-semibold text-right">False Starts / Errors</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredSessions.map((s) => {
                  const st = calculateSessionStatistics(s);
                  const confirming = confirmDeleteId === s.sessionId;
                  return (
                    <tr key={s.sessionId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-navy-900 whitespace-nowrap">
                        {s.sessionId}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                        {s.participantId}
                        {s.participantLabel ? (
                          <span className="ml-1 font-sans text-slate-500">({s.participantLabel})</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            s.experimentType === 'visual'
                              ? 'text-navy-800'
                              : s.experimentType === 'auditory'
                              ? 'text-violet-800'
                              : 'text-emerald-800'
                          }`}
                        >
                          {formatTypeLabel(s.experimentType)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {new Date(s.completedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                        {formatMs(st.meanMs, true)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700">
                        {s.validResponses} / {s.plannedTrials}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-700">
                        {s.falseStarts}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewReport(s.sessionId)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-navy-900 hover:bg-slate-50"
                          >
                            <FileText className="h-3 w-3" />
                            Report
                          </button>

                          {!confirming ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(s.sessionId)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                              aria-label={`Delete session ${s.sessionId}`}
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteSession(s.sessionId);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-md bg-rose-700 px-2 py-1 text-xs font-semibold text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
                              >
                                Cancel
                              </button>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
