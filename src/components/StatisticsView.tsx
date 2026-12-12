import React, { useMemo, useState } from 'react';
import { ExperimentSession, NavModuleId, Participant } from '../types/lab';
import {
  calculateAggregateStatistics,
  calculateSessionStatistics,
  calculateStroopStatistics,
  formatMs,
  formatPct,
} from '../utils/statistics';
import {
  TrialReactionTimeChart,
  ModalityMeanComparisonChart,
  ReactionTimeDistributionChart,
  ParticipantComparisonChart,
  StroopInterferenceChart,
} from './LabCharts';

interface StatisticsViewProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  onNavigate: (module: NavModuleId) => void;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  participants,
  sessions,
  onNavigate,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    sessions[0]?.sessionId || ''
  );
  const [scopeMode, setScopeMode] = useState<'session' | 'all'>('session');

  const activeSession = useMemo(() => {
    if (sessions.length === 0) return null;
    return sessions.find((s) => s.sessionId === selectedSessionId) || sessions[0];
  }, [sessions, selectedSessionId]);

  const stats = useMemo(() => {
    if (scopeMode === 'session' && activeSession) {
      return calculateSessionStatistics(activeSession);
    }
    return calculateAggregateStatistics(sessions);
  }, [scopeMode, activeSession, sessions]);

  const stroopSessions = useMemo(() => {
    if (scopeMode === 'session' && activeSession) {
      return activeSession.experimentType === 'stroop' ? [activeSession] : [];
    }
    return sessions.filter((s) => s.experimentType === 'stroop');
  }, [scopeMode, activeSession, sessions]);

  const stroopStats = useMemo(
    () => (stroopSessions.length > 0 ? calculateStroopStatistics(stroopSessions) : null),
    [stroopSessions]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Quantitative Analysis
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            Results &amp; Statistical Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Descriptive statistics computed strictly from valid test observations (false starts,
            incorrect Stroop classifications, and practice trials excluded from reaction-time averages).
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setScopeMode('session')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  scopeMode === 'session'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Selected Session
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  scopeMode === 'all'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                All Sessions ({sessions.length})
              </button>
            </div>

            {scopeMode === 'session' && (
              <select
                aria-label="Select session for statistical analysis"
                value={activeSession?.sessionId || ''}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-navy-900 focus:border-violet-600 focus:outline-none"
              >
                {sessions.map((s) => (
                  <option key={s.sessionId} value={s.sessionId}>
                    {s.sessionId} · {s.participantId} ({s.experimentType})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {sessions.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-navy-900">
            No Experimental Sessions Recorded Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Complete a Visual, Auditory, or Stroop experiment to compute empirical mean, median,
            standard deviation, range, interference effects, and accuracy metrics.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('visual-experiment')}
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Run Visual Experiment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auditory-experiment')}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Run Auditory Experiment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stroop-experiment')}
              className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
            >
              Run Stroop Experiment
            </button>
          </div>
        </section>
      ) : (
        <>
          {!stats.hasValidData && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No valid test observations exist in the selected scope ({stats.falseStartCount} false
              start/error{stats.falseStartCount === 1 ? '' : 's'} recorded). Mean, median, and
              standard deviation are withheld to avoid division by zero.
            </div>
          )}

          {/* Primary Metrics Grid */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Arithmetic Mean (x̄)</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-navy-900 tabular-nums">
                {formatMs(stats.meanMs)}
                {stats.hasValidData && <span className="ml-1 text-xs font-normal text-slate-500">ms</span>}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Σx / n valid observations</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Median</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-navy-900 tabular-nums">
                {formatMs(stats.medianMs)}
                {stats.hasValidData && <span className="ml-1 text-xs font-normal text-slate-500">ms</span>}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Middle value of sorted RTs</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Population Std. Dev (σ)</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-violet-800 tabular-nums">
                {formatMs(stats.stdDevMs)}
                {stats.hasValidData && <span className="ml-1 text-xs font-normal text-slate-500">ms</span>}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">√[Σ(x − x̄)² / n]</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Accuracy</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatPct(stats.accuracyPct)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {stats.validCount} valid / {stats.plannedTrials} planned ({stats.falseStartCount} excluded)
              </p>
            </div>
          </section>

          {/* Stroop Interference Panel (when Stroop trials exist in scope) */}
          {stroopStats && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-navy-900">
                    Stroop Interference Analysis ({stroopSessions.length} session
                    {stroopSessions.length === 1 ? '' : 's'})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Interference Effect = Incongruent Mean RT − Congruent Mean RT (correct trials)
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-violet-800">
                  Interference:{' '}
                  {stroopStats.interferenceEffectMs !== null
                    ? `${stroopStats.interferenceEffectMs >= 0 ? '+' : ''}${stroopStats.interferenceEffectMs.toFixed(2)} ms`
                    : '—'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="font-medium text-slate-500">Congruent Condition</p>
                  <p className="mt-1 font-mono text-xl font-bold text-navy-900 tabular-nums">
                    {formatMs(stroopStats.congruentStats.meanMs, true)}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Median {formatMs(stroopStats.congruentStats.medianMs, true)} · SD{' '}
                    {formatMs(stroopStats.congruentStats.stdDevMs, true)} · Accuracy{' '}
                    {formatPct(stroopStats.congruentStats.accuracyPct)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="font-medium text-slate-500">Incongruent Condition</p>
                  <p className="mt-1 font-mono text-xl font-bold text-violet-800 tabular-nums">
                    {formatMs(stroopStats.incongruentStats.meanMs, true)}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Median {formatMs(stroopStats.incongruentStats.medianMs, true)} · SD{' '}
                    {formatMs(stroopStats.incongruentStats.stdDevMs, true)} · Accuracy{' '}
                    {formatPct(stroopStats.incongruentStats.accuracyPct)}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="font-medium text-slate-500">Interference &amp; Error Cost</p>
                  <p className="mt-1 font-mono text-xl font-bold text-navy-900 tabular-nums">
                    {stroopStats.medianInterferenceMs !== null
                      ? `Median Δ ${stroopStats.medianInterferenceMs >= 0 ? '+' : ''}${stroopStats.medianInterferenceMs.toFixed(2)} ms`
                      : '—'}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Congruent errors: {stroopStats.congruentErrors} · Incongruent errors:{' '}
                    {stroopStats.incongruentErrors}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Secondary Dispersion & Counts Table */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
              <h2 className="text-sm font-semibold text-navy-900">
                Complete Statistical Breakdown (2 Decimal Places)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-white text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Metric</th>
                    <th className="px-5 py-3 font-semibold">Formula / Definition</th>
                    <th className="px-5 py-3 font-semibold text-right">Computed Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Planned Test Trials</td>
                    <td className="px-5 py-3 text-slate-600">Total scheduled test trials (excluding practice trials)</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{stats.plannedTrials}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Valid Observations (n)</td>
                    <td className="px-5 py-3 text-slate-600">Correct responses registered strictly after stimulus onset</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">{stats.validCount}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Excluded Trials (False Starts / Errors)</td>
                    <td className="px-5 py-3 text-slate-600">Premature inputs or incorrect color choices recorded separately</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-rose-700 font-semibold">{stats.falseStartCount}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Minimum Reaction Time</td>
                    <td className="px-5 py-3 text-slate-600">Fastest valid observation in set</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{formatMs(stats.minMs, true)}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Maximum Reaction Time</td>
                    <td className="px-5 py-3 text-slate-600">Slowest valid observation in set</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{formatMs(stats.maxMs, true)}</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Range</td>
                    <td className="px-5 py-3 text-slate-600">Maximum − Minimum</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">{formatMs(stats.rangeMs, true)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Graphical Representation */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <TrialReactionTimeChart session={activeSession} />
            {stroopSessions.length > 0 ? (
              <StroopInterferenceChart sessions={stroopSessions} />
            ) : (
              <ModalityMeanComparisonChart sessions={sessions} />
            )}
            <ReactionTimeDistributionChart sessions={sessions} />
            <ParticipantComparisonChart participants={participants} sessions={sessions} />
          </section>
        </>
      )}
    </div>
  );
};
