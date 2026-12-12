import React, { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { ExperimentSession, NavModuleId, Participant } from '../types/lab';
import { compareVisualAndAuditory, formatMs, formatPct } from '../utils/statistics';
import {
  ModalityMeanComparisonChart,
  ReactionTimeDistributionChart,
} from './LabCharts';

interface ComparisonViewProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  onNavigate: (module: NavModuleId) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  participants,
  sessions,
  onNavigate,
}) => {
  const [participantFilter, setParticipantFilter] = useState<string>('ALL');

  const scopedSessions = useMemo(() => {
    if (participantFilter === 'ALL') return sessions;
    return sessions.filter((s) => s.participantId === participantFilter);
  }, [sessions, participantFilter]);

  const comparison = useMemo(
    () => compareVisualAndAuditory(sessions, participantFilter),
    [sessions, participantFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Cross-Modality Inspection
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            Visual and Auditory Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare completed visual and auditory reaction-time sessions across all records or for an
            individual participant.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="comp-participant-filter" className="text-xs font-medium text-slate-600">
            Participant Scope:
          </label>
          <select
            id="comp-participant-filter"
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-navy-900 focus:border-violet-600 focus:outline-none"
          >
            <option value="ALL">All Participants ({sessions.length} sessions)</option>
            {participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
                {p.label ? ` — ${p.label}` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {scopedSessions.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-navy-900">
            No Sessions Available for Comparison
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Complete both a Visual Reaction Time session and an Auditory Reaction Time session to
            compare sensory modalities empirically.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('visual-experiment')}
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Start Visual Test
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auditory-experiment')}
              className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
            >
              Start Auditory Test
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Modality Summary Table */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-navy-900">
                Empirical Modality Comparison Matrix
              </h2>
              <span className="text-xs font-mono text-slate-600">
                Difference (Visual Mean − Auditory Mean):{' '}
                <strong>
                  {comparison.meanDifferenceMs !== null
                    ? `${comparison.meanDifferenceMs >= 0 ? '+' : ''}${comparison.meanDifferenceMs.toFixed(2)} ms`
                    : 'Requires valid observations in both modalities'}
                </strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Parameter</th>
                    <th className="px-5 py-3 font-semibold text-right">Visual Modality</th>
                    <th className="px-5 py-3 font-semibold text-right">Auditory Modality</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Completed Sessions</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {comparison.visualSessionCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {comparison.auditorySessionCount}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Valid Observations (n)</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {comparison.visualStats.validCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {comparison.auditoryStats.validCount}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Mean Reaction Time</td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-navy-900 tabular-nums">
                      {formatMs(comparison.visualStats.meanMs, true)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-violet-800 tabular-nums">
                      {formatMs(comparison.auditoryStats.meanMs, true)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Median Reaction Time</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatMs(comparison.visualStats.medianMs, true)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatMs(comparison.auditoryStats.medianMs, true)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Population Standard Deviation</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatMs(comparison.visualStats.stdDevMs, true)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatMs(comparison.auditoryStats.stdDevMs, true)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-navy-900">Accuracy</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatPct(comparison.visualStats.accuracyPct)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatPct(comparison.auditoryStats.accuracyPct)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Scientific Methodological Caution */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex items-start gap-3">
            <Info className="h-5 w-5 shrink-0 text-navy-800 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p className="font-semibold text-navy-900">
                Methodological Note on Modality Differences
              </p>
              <p>
                Observed differences between visual and auditory reaction times in this virtual
                laboratory reflect the specific recorded trials on this device and do not establish
                a universal rule that one sensory modality is always faster. Hardware and
                stimulus-presentation pipelines—including display refresh intervals (e.g., 60 Hz ≈
                16.7 ms per frame), audio driver/DAC output buffering, Bluetooth speaker delay,
                browser event scheduling, and ambient conditions—can shift visual and auditory
                measurements differently.
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <ModalityMeanComparisonChart sessions={scopedSessions} />
            <ReactionTimeDistributionChart sessions={scopedSessions} />
          </section>
        </>
      )}
    </div>
  );
};
