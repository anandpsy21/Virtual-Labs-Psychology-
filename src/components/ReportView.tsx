import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer, FileDown } from 'lucide-react';
import { ExperimentSession, NavModuleId, Participant } from '../types/lab';
import {
  calculateSessionStatistics,
  calculateStroopStatistics,
  formatMs,
  formatPct,
} from '../utils/statistics';
import {
  exportAllSessionsCsv,
  exportAllSessionsJson,
  exportSingleSessionCsv,
  exportSingleSessionJson,
  formatExperimentTypeName,
} from '../utils/storage';
import { StroopInterferenceChart, TrialReactionTimeChart } from './LabCharts';

interface ReportViewProps {
  sessions: ExperimentSession[];
  participants: Participant[];
  initialSessionId?: string | null;
  onNavigate: (module: NavModuleId) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  sessions,
  participants,
  initialSessionId,
  onNavigate,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    initialSessionId || sessions[0]?.sessionId || ''
  );

  useEffect(() => {
    if (initialSessionId && sessions.some((s) => s.sessionId === initialSessionId)) {
      setSelectedSessionId(initialSessionId);
    }
  }, [initialSessionId, sessions]);

  const session = useMemo(() => {
    if (sessions.length === 0) return null;
    return sessions.find((s) => s.sessionId === selectedSessionId) || sessions[0];
  }, [sessions, selectedSessionId]);

  const stats = useMemo(() => (session ? calculateSessionStatistics(session) : null), [session]);
  const stroopStats = useMemo(
    () => (session && session.experimentType === 'stroop' ? calculateStroopStatistics([session]) : null),
    [session]
  );

  const handlePrint = () => {
    window.print();
  };

  if (sessions.length === 0 || !session || !stats) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Academic Documentation
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            Reports &amp; Downloads
          </h1>
        </div>
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="font-display text-lg font-semibold text-navy-900">
            No Session Reports Available
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Complete at least one Visual, Auditory, or Stroop experiment to generate a formal
            university laboratory report and export CSV or JSON observations.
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
      </div>
    );
  }

  const isVisual = session.experimentType === 'visual';
  const isStroop = session.experimentType === 'stroop';
  const testTrials = session.trials.filter((t) => !t.isPractice);

  return (
    <div className="space-y-6">
      {/* Screen-only Control Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="report-session-select" className="text-xs font-semibold text-slate-600">
            Select Session Report:
          </label>
          <select
            id="report-session-select"
            value={session.sessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-navy-900 focus:border-violet-600 focus:outline-none"
          >
            {sessions.map((s) => (
              <option key={s.sessionId} value={s.sessionId}>
                {s.sessionId} · {s.participantId} ({formatExperimentTypeName(s.experimentType)})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportSingleSessionCsv(session)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
          <button
            type="button"
            onClick={() => exportSingleSessionJson(session)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download JSON
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            title="Opens the browser print dialog where you can choose Save as PDF"
          >
            <FileDown className="h-3.5 w-3.5" />
            Save as PDF
          </button>
          <button
            type="button"
            onClick={() => exportAllSessionsCsv(sessions)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export All CSV
          </button>
          <button
            type="button"
            onClick={() => exportAllSessionsJson(sessions, participants)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export All JSON
          </button>
        </div>
      </div>

      {/* Printable Academic Laboratory Report */}
      <article className="print-container rounded-xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6">
        <header className="border-b-2 border-navy-900 pb-5 text-center">
          <p className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
            University Department of Psychology
          </p>
          <p className="text-sm font-bold text-navy-900">
            B.N. Mandal University, Madhepura, Bihar, India
          </p>
          <h1 className="mt-3 font-display text-xl sm:text-2xl font-bold text-navy-900">
            VIRTUAL PSYCHOLOGY LABORATORY – INDIVIDUAL EXPERIMENT REPORT
          </h1>
          <p className="mt-1 text-sm font-medium text-violet-800">
            {isStroop
              ? 'Stroop Color-Word Interference Cognitive Experiment'
              : `Measurement of Simple ${isVisual ? 'Visual' : 'Auditory'} Human Reaction Time`}
          </p>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-slate-200 pb-5 text-xs">
          <div>
            <p className="text-slate-500">Session ID</p>
            <p className="mt-0.5 font-mono font-semibold text-navy-900">{session.sessionId}</p>
          </div>
          <div>
            <p className="text-slate-500">Participant ID / Label</p>
            <p className="mt-0.5 font-mono font-semibold text-navy-900">
              {session.participantId}
              {session.participantLabel ? ` (${session.participantLabel})` : ''}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Date &amp; Time</p>
            <p className="mt-0.5 font-medium text-navy-900">
              {new Date(session.completedAt).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Planned Test Trials</p>
            <p className="mt-0.5 font-mono font-semibold text-navy-900">
              {session.plannedTrials} ({isStroop ? '4' : '2'} practice trials excluded)
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              1. Objective
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-700">
              {isStroop
                ? 'To measure cognitive interference during selective color naming by comparing reaction time and accuracy across congruent and incongruent color-word trials.'
                : `To measure the participant's simple ${isVisual ? 'visual' : 'auditory'} reaction time in milliseconds (ms) using a standardized stimulus-response paradigm, and to compute central tendency, dispersion, and response accuracy from valid empirical trials.`}
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              2. Experimental Procedure
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-700">
              {isStroop
                ? `Following 4 practice trials, ${session.plannedTrials} balanced test trials (50% congruent, 50% incongruent) were presented in randomized order. The participant identified the ink color of each word via button press or R/G/B/Y keys while ignoring the written word. Latency was recorded using performance.now().`
                : `Following 2 non-scored practice trials, ${session.plannedTrials} test trials were administered. In each trial, a randomized foreperiod between 1500 ms and 4000 ms preceded the ${
                    isVisual
                      ? 'presentation of a high-contrast green circular visual stimulus.'
                      : 'playback of a calibrated 1000 Hz Web Audio tone.'
                  } Elapsed time from software stimulus onset to response (button press or SPACE key) was recorded using performance.now(). Premature responses were logged separately as false starts.`}
            </p>
          </div>
        </section>

        {/* Statistical Summary */}
        <section className="print-break-inside-avoid space-y-4">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
            3. Statistical Summary
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Mean Reaction Time</p>
              <p className="mt-1 font-mono text-base font-bold text-navy-900 tabular-nums">
                {formatMs(stats.meanMs, true)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Median Reaction Time</p>
              <p className="mt-1 font-mono text-base font-bold text-navy-900 tabular-nums">
                {formatMs(stats.medianMs, true)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Minimum / Maximum</p>
              <p className="mt-1 font-mono text-sm font-bold text-navy-900 tabular-nums">
                {formatMs(stats.minMs)} / {formatMs(stats.maxMs)} ms
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Population SD (σ)</p>
              <p className="mt-1 font-mono text-base font-bold text-navy-900 tabular-nums">
                {formatMs(stats.stdDevMs, true)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Range</p>
              <p className="mt-1 font-mono text-sm font-semibold text-navy-900 tabular-nums">
                {formatMs(stats.rangeMs, true)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">{isStroop ? 'Correct Responses' : 'Valid Responses'}</p>
              <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {session.validResponses} / {session.plannedTrials}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">{isStroop ? 'Incorrect Responses' : 'False Starts'}</p>
              <p className="mt-1 font-mono text-sm font-semibold text-rose-700 tabular-nums">
                {session.falseStarts}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-slate-500">Accuracy</p>
              <p className="mt-1 font-mono text-sm font-semibold text-navy-900 tabular-nums">
                {formatPct(stats.accuracyPct)}
              </p>
            </div>
          </div>

          {isStroop && stroopStats && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Congruent Mean RT</p>
                <p className="mt-1 font-mono text-base font-bold text-navy-900 tabular-nums">
                  {formatMs(stroopStats.congruentStats.meanMs, true)}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Accuracy {formatPct(stroopStats.congruentStats.accuracyPct)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Incongruent Mean RT</p>
                <p className="mt-1 font-mono text-base font-bold text-violet-800 tabular-nums">
                  {formatMs(stroopStats.incongruentStats.meanMs, true)}
                </p>
                <p className="text-slate-500 mt-0.5">
                  Accuracy {formatPct(stroopStats.incongruentStats.accuracyPct)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-slate-500">Interference Effect (Incongruent − Congruent)</p>
                <p className="mt-1 font-mono text-base font-bold text-navy-900 tabular-nums">
                  {stroopStats.interferenceEffectMs !== null
                    ? `${stroopStats.interferenceEffectMs >= 0 ? '+' : ''}${stroopStats.interferenceEffectMs.toFixed(2)} ms`
                    : '—'}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Graphical Representation */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
            4. Graphical Representation
          </h2>
          {isStroop && <StroopInterferenceChart sessions={[session]} />}
          <TrialReactionTimeChart session={session} title="Trial-by-Trial Reaction Time Profile" />
        </section>

        {/* Trial-by-Trial Observations Table */}
        <section className="print-break-inside-avoid">
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">
            5. Trial-by-Trial Test Observations
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                {isStroop ? (
                  <tr>
                    <th className="px-3 py-2 font-semibold">Trial #</th>
                    <th className="px-3 py-2 font-semibold">Condition</th>
                    <th className="px-3 py-2 font-semibold">Word / Ink</th>
                    <th className="px-3 py-2 font-semibold">Response</th>
                    <th className="px-3 py-2 font-semibold">Reaction Time (ms)</th>
                    <th className="px-3 py-2 font-semibold">Outcome</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="px-3 py-2 font-semibold">Trial #</th>
                    <th className="px-3 py-2 font-semibold">Random Delay (ms)</th>
                    <th className="px-3 py-2 font-semibold">Reaction Time (ms)</th>
                    <th className="px-3 py-2 font-semibold">Outcome</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {testTrials.map((t) =>
                  isStroop ? (
                    <tr key={t.trialNumber}>
                      <td className="px-3 py-2 font-mono tabular-nums">{t.trialNumber}</td>
                      <td className="px-3 py-2 capitalize">{t.stroopCondition}</td>
                      <td className="px-3 py-2 font-mono">
                        {t.stroopWord} / {t.stroopInkColor}
                      </td>
                      <td className="px-3 py-2 font-mono">{t.participantResponse}</td>
                      <td className="px-3 py-2 font-mono font-semibold tabular-nums">
                        {t.reactionTimeMs !== null ? t.reactionTimeMs.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2">{t.isCorrect ? 'Correct' : 'Incorrect'}</td>
                    </tr>
                  ) : (
                    <tr key={t.trialNumber}>
                      <td className="px-3 py-2 font-mono tabular-nums">{t.trialNumber}</td>
                      <td className="px-3 py-2 font-mono tabular-nums">{t.delayMs.toFixed(0)}</td>
                      <td className="px-3 py-2 font-mono font-semibold tabular-nums">
                        {t.reactionTimeMs !== null ? t.reactionTimeMs.toFixed(2) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {t.outcome === 'valid' ? 'Valid' : 'False Start (Excluded)'}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Interpretation, Conclusion, and Limitations */}
        <section className="space-y-4 border-t border-slate-200 pt-5 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              6. Interpretation
            </h2>
            <p className="mt-1.5">
              {stats.hasValidData ? (
                isStroop && stroopStats ? (
                  <>
                    Participant <strong className="font-mono">{session.participantId}</strong>{' '}
                    achieved an overall accuracy of {formatPct(stats.accuracyPct)} across{' '}
                    {session.plannedTrials} Stroop trials. Mean correct response time was{' '}
                    <strong className="font-mono">
                      {formatMs(stroopStats.congruentStats.meanMs, true)}
                    </strong>{' '}
                    in congruent trials and{' '}
                    <strong className="font-mono">
                      {formatMs(stroopStats.incongruentStats.meanMs, true)}
                    </strong>{' '}
                    in incongruent trials, yielding a Stroop interference difference of{' '}
                    <strong className="font-mono">
                      {stroopStats.interferenceEffectMs !== null
                        ? `${stroopStats.interferenceEffectMs >= 0 ? '+' : ''}${stroopStats.interferenceEffectMs.toFixed(2)} ms`
                        : '—'}
                    </strong>
                    .
                  </>
                ) : (
                  <>
                    Across {session.plannedTrials} scheduled test trials, participant{' '}
                    <strong className="font-mono">{session.participantId}</strong> produced{' '}
                    {session.validResponses} valid responses and {session.falseStarts} premature
                    responses (accuracy {formatPct(stats.accuracyPct)}). The arithmetic mean
                    reaction time was{' '}
                    <strong className="font-mono">{formatMs(stats.meanMs, true)}</strong> with a
                    median of{' '}
                    <strong className="font-mono">{formatMs(stats.medianMs, true)}</strong> and a
                    population standard deviation of{' '}
                    <strong className="font-mono">{formatMs(stats.stdDevMs, true)}</strong> across a
                    range of {formatMs(stats.rangeMs, true)}. These figures describe intra-session
                    response latency under the present browser and hardware conditions and do not
                    constitute clinical norms or diagnostic classifications.
                  </>
                )
              ) : (
                <>
                  No valid responses were captured in this session ({session.falseStarts}{' '}
                  errors/false starts out of {session.plannedTrials} planned trials), so central
                  tendency and dispersion statistics are undefined.
                </>
              )}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              7. Conclusion
            </h2>
            <p className="mt-1.5">
              The {formatExperimentTypeName(session.experimentType)} experiment was completed using
              high-resolution software timing via{' '}
              <code className="font-mono text-xs">performance.now()</code>. Recorded trial
              observations demonstrate empirical measurement and quantitative analysis in an
              educational virtual psychology laboratory.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              8. Methodological &amp; Hardware Limitations
            </h2>
            <p className="mt-1.5">
              This is an educational virtual laboratory, not a clinically validated diagnostic
              instrument. Software timestamps captured via{' '}
              <code className="font-mono text-xs">performance.now()</code> reflect browser event
              timing and may differ from physical stimulus onset due to display refresh rates,
              browser task scheduling, audio output buffering latency, keyboard/mouse/touchscreen
              polling intervals, operating system interrupt delays, and device hardware differences.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
};
