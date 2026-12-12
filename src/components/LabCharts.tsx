import React, { useState } from 'react';
import { ExperimentSession, Participant } from '../types/lab';
import { calculateAggregateStatistics, calculateStroopStatistics } from '../utils/statistics';

interface EmptyChartProps {
  title: string;
  message: string;
}

const EmptyChartState: React.FC<EmptyChartProps> = ({ title, message }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
    <div className="mt-4 flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
      <p className="max-w-sm text-xs leading-relaxed text-slate-500">{message}</p>
    </div>
  </div>
);

/* 1. Reaction Time Across Individual Trials */
interface TrialChartProps {
  session: ExperimentSession | null;
  title?: string;
}

export const TrialReactionTimeChart: React.FC<TrialChartProps> = ({
  session,
  title = '1. Reaction Time Across Individual Trials',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!session) {
    return (
      <EmptyChartState
        title={title}
        message="Select or complete an experimental session to inspect trial-by-trial reaction times."
      />
    );
  }

  const testTrials = session.trials.filter((t) => !t.isPractice);
  const validTrials = testTrials.filter(
    (t) => t.outcome === 'valid' && t.reactionTimeMs !== null
  );

  if (testTrials.length === 0 || validTrials.length === 0) {
    return (
      <EmptyChartState
        title={title}
        message="This session contains no valid test trial measurements to plot."
      />
    );
  }

  const width = 680;
  const height = 280;
  const pad = { top: 24, right: 24, bottom: 48, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const rts = validTrials.map((t) => t.reactionTimeMs as number);
  const meanRt = rts.reduce((a, b) => a + b, 0) / rts.length;
  const minVal = Math.max(0, Math.floor((Math.min(...rts) - 40) / 50) * 50);
  const maxVal = Math.ceil((Math.max(...rts) + 40) / 50) * 50;
  const ySpan = Math.max(50, maxVal - minVal);

  const xForIndex = (idx: number) =>
    testTrials.length === 1
      ? pad.left + plotW / 2
      : pad.left + (idx / (testTrials.length - 1)) * plotW;

  const yForValue = (val: number) =>
    pad.top + plotH - ((val - minVal) / ySpan) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => minVal + f * ySpan);

  const validPoints = testTrials
    .map((t, idx) =>
      t.outcome === 'valid' && t.reactionTimeMs !== null
        ? { x: xForIndex(idx), y: yForValue(t.reactionTimeMs), trial: t, idx }
        : null
    )
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const polylinePoints = validPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const hovered = hoverIdx !== null ? testTrials[hoverIdx] : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          <p className="text-xs text-slate-500">
            Session {session.sessionId} · {session.experimentType === 'visual' ? 'Visual' : 'Auditory'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy-900" />
            Valid Trial (ms)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-violet-600" />
            Mean ({meanRt.toFixed(2)} ms)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-rose-600" />
            False Start
          </span>
        </div>
      </div>

      <div className="mt-3 relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {/* Y-axis grid */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke="#94a3b8" />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94a3b8"
          />

          {/* Mean reference line */}
          <line
            x1={pad.left}
            y1={yForValue(meanRt)}
            x2={width - pad.right}
            y2={yForValue(meanRt)}
            stroke="#6d28d9"
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />

          {/* Connecting line */}
          {validPoints.length > 1 && (
            <polyline
              fill="none"
              stroke="#0f2547"
              strokeWidth={2}
              points={polylinePoints}
            />
          )}

          {/* Points & X-axis labels */}
          {testTrials.map((t, idx) => {
            const x = xForIndex(idx);
            const isHovered = hoverIdx === idx;
            const showLabel =
              testTrials.length <= 10 || idx === 0 || idx === testTrials.length - 1 || (idx + 1) % 2 === 0;

            return (
              <g
                key={t.trialNumber}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                className="cursor-pointer"
              >
                {showLabel && (
                  <text
                    x={x}
                    y={height - pad.bottom + 16}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    T{t.trialNumber}
                  </text>
                )}

                {t.outcome === 'valid' && t.reactionTimeMs !== null ? (
                  <circle
                    cx={x}
                    cy={yForValue(t.reactionTimeMs)}
                    r={isHovered ? 6 : 4.5}
                    fill={isHovered ? '#6d28d9' : '#0f2547'}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                ) : (
                  <rect
                    x={x - 4}
                    y={height - pad.bottom - 14}
                    width={8}
                    height={8}
                    transform={`rotate(45 ${x} ${height - pad.bottom - 10})`}
                    fill="#e11d48"
                  />
                )}
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={pad.left + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Test Trial Number (Trial #)
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Reaction Time (ms)
          </text>
        </svg>

        {hovered && (
          <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-mono flex flex-wrap gap-x-4">
            <span>Trial #{hovered.trialNumber}</span>
            <span>Foreperiod: {hovered.delayMs.toFixed(0)} ms</span>
            <span>
              {hovered.outcome === 'valid' && hovered.reactionTimeMs !== null
                ? `Reaction Time: ${hovered.reactionTimeMs.toFixed(2)} ms`
                : 'Outcome: False Start (Excluded)'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/* 2. Visual vs Auditory Mean Reaction Time */
interface ModalityBarProps {
  sessions: ExperimentSession[];
  title?: string;
}

export const ModalityMeanComparisonChart: React.FC<ModalityBarProps> = ({
  sessions,
  title = '2. Visual vs. Auditory Mean Reaction Time',
}) => {
  const visualSessions = sessions.filter((s) => s.experimentType === 'visual');
  const auditorySessions = sessions.filter((s) => s.experimentType === 'auditory');
  const vStats = calculateAggregateStatistics(visualSessions);
  const aStats = calculateAggregateStatistics(auditorySessions);

  if (!vStats.hasValidData && !aStats.hasValidData) {
    return (
      <EmptyChartState
        title={title}
        message="Complete at least one Visual or Auditory session to compare modality mean reaction times."
      />
    );
  }

  const width = 560;
  const height = 270;
  const pad = { top: 28, right: 32, bottom: 48, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const candidates = [
    vStats.meanMs !== null ? vStats.meanMs + (vStats.stdDevMs ?? 0) : 0,
    aStats.meanMs !== null ? aStats.meanMs + (aStats.stdDevMs ?? 0) : 0,
  ];
  const maxY = Math.max(100, Math.ceil((Math.max(...candidates) + 40) / 50) * 50);
  const yForValue = (val: number) => pad.top + plotH - (val / maxY) * plotH;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);

  const bars = [
    {
      label: 'Visual Modality',
      stats: vStats,
      color: '#0f2547',
      xCenter: pad.left + plotW * 0.3,
    },
    {
      label: 'Auditory Modality',
      stats: aStats,
      color: '#6d28d9',
      xCenter: pad.left + plotW * 0.7,
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          <p className="text-xs text-slate-500">Bars show arithmetic mean; whiskers show ±1 SD</p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-navy-900" />
            Visual (n={vStats.validCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-violet-700" />
            Auditory (n={aStats.validCount})
          </span>
        </div>
      </div>

      <div className="mt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke="#94a3b8" />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94a3b8"
          />

          {bars.map((bar) => {
            const barW = 72;
            const mean = bar.stats.meanMs;
            const sd = bar.stats.stdDevMs ?? 0;

            return (
              <g key={bar.label}>
                <text
                  x={bar.xCenter}
                  y={height - pad.bottom + 18}
                  textAnchor="middle"
                  className="fill-slate-700 text-[11px] font-medium"
                >
                  {bar.label}
                </text>
                {mean !== null ? (
                  <>
                    <rect
                      x={bar.xCenter - barW / 2}
                      y={yForValue(mean)}
                      width={barW}
                      height={height - pad.bottom - yForValue(mean)}
                      rx={4}
                      fill={bar.color}
                    />
                    {/* SD Whisker */}
                    <line
                      x1={bar.xCenter}
                      y1={yForValue(mean + sd)}
                      x2={bar.xCenter}
                      y2={yForValue(Math.max(0, mean - sd))}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <line
                      x1={bar.xCenter - 8}
                      y1={yForValue(mean + sd)}
                      x2={bar.xCenter + 8}
                      y2={yForValue(mean + sd)}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <line
                      x1={bar.xCenter - 8}
                      y1={yForValue(Math.max(0, mean - sd))}
                      x2={bar.xCenter + 8}
                      y2={yForValue(Math.max(0, mean - sd))}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <text
                      x={bar.xCenter}
                      y={yForValue(mean + sd) - 8}
                      textAnchor="middle"
                      className="fill-navy-900 font-mono text-[11px] font-semibold"
                    >
                      {mean.toFixed(2)} ms
                    </text>
                  </>
                ) : (
                  <text
                    x={bar.xCenter}
                    y={pad.top + plotH / 2}
                    textAnchor="middle"
                    className="fill-slate-400 text-[11px]"
                  >
                    No observations
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Sensory Modality
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Mean Reaction Time (ms)
          </text>
        </svg>
      </div>
    </div>
  );
};

/* 3. Distribution of Reaction-Time Observations */
interface DistributionChartProps {
  sessions: ExperimentSession[];
  title?: string;
}

export const ReactionTimeDistributionChart: React.FC<DistributionChartProps> = ({
  sessions,
  title = '3. Distribution of Reaction-Time Observations',
}) => {
  const visualTimes = sessions
    .filter((s) => s.experimentType === 'visual')
    .flatMap((s) => s.reactionTimesMs);
  const auditoryTimes = sessions
    .filter((s) => s.experimentType === 'auditory')
    .flatMap((s) => s.reactionTimesMs);

  const allTimes = [...visualTimes, ...auditoryTimes];

  if (allTimes.length === 0) {
    return (
      <EmptyChartState
        title={title}
        message="Record valid reaction-time observations to view their frequency distribution across millisecond intervals."
      />
    );
  }

  const binSize = 50;
  const minBin = Math.floor(Math.min(...allTimes) / binSize) * binSize;
  const maxBin = Math.max(minBin + binSize, Math.ceil((Math.max(...allTimes) + 1) / binSize) * binSize);
  const bins: Array<{ start: number; end: number; visual: number; auditory: number }> = [];

  for (let start = minBin; start < maxBin; start += binSize) {
    const end = start + binSize;
    const visual = visualTimes.filter((v) => v >= start && v < end).length;
    const auditory = auditoryTimes.filter((v) => v >= start && v < end).length;
    bins.push({ start, end, visual, auditory });
  }

  const maxCount = Math.max(1, ...bins.map((b) => Math.max(b.visual, b.auditory)));
  const width = 620;
  const height = 260;
  const pad = { top: 24, right: 20, bottom: 52, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const yForCount = (c: number) => pad.top + plotH - (c / maxCount) * plotH;
  const stepW = plotW / Math.max(1, bins.length);
  const subBarW = Math.max(6, Math.min(22, stepW * 0.36));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          <p className="text-xs text-slate-500">50 ms interval bins across {allTimes.length} valid trials</p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-navy-900" />
            Visual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-violet-700" />
            Auditory
          </span>
        </div>
      </div>

      <div className="mt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {Array.from({ length: maxCount + 1 }, (_, i) => i)
            .filter((c) => maxCount <= 8 || c % Math.ceil(maxCount / 5) === 0 || c === maxCount)
            .map((count) => {
              const y = yForCount(count);
              return (
                <g key={count}>
                  <line
                    x1={pad.left}
                    y1={y}
                    x2={width - pad.right}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={pad.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    {count}
                  </text>
                </g>
              );
            })}

          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke="#94a3b8" />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94a3b8"
          />

          {bins.map((b, i) => {
            const center = pad.left + (i + 0.5) * stepW;
            const vH = height - pad.bottom - yForCount(b.visual);
            const aH = height - pad.bottom - yForCount(b.auditory);

            return (
              <g key={b.start}>
                {b.visual > 0 && (
                  <rect
                    x={center - subBarW - 1}
                    y={yForCount(b.visual)}
                    width={subBarW}
                    height={vH}
                    rx={2}
                    fill="#0f2547"
                  />
                )}
                {b.auditory > 0 && (
                  <rect
                    x={center + 1}
                    y={yForCount(b.auditory)}
                    width={subBarW}
                    height={aH}
                    rx={2}
                    fill="#6d28d9"
                  />
                )}
                <text
                  x={center}
                  y={height - pad.bottom + 15}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[9px]"
                >
                  {b.start}–{b.end}
                </text>
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Reaction Time Interval (ms)
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Observation Count (Trials)
          </text>
        </svg>
      </div>
    </div>
  );
};

/* 4. Participant-wise Comparison */
interface ParticipantComparisonProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  title?: string;
}

export const ParticipantComparisonChart: React.FC<ParticipantComparisonProps> = ({
  participants,
  sessions,
  title = '4. Participant-Wise Mean Reaction Time Comparison',
}) => {
  const rows = participants
    .map((p) => {
      const pSessions = sessions.filter((s) => s.participantId === p.id);
      const stats = calculateAggregateStatistics(pSessions);
      return {
        participant: p,
        stats,
      };
    })
    .filter((r) => r.stats.hasValidData && r.stats.meanMs !== null);

  if (rows.length < 2) {
    return (
      <EmptyChartState
        title={title}
        message="At least 2 distinct participants with valid completed sessions are required to display a participant-wise comparison."
      />
    );
  }

  const width = 620;
  const height = 260;
  const pad = { top: 24, right: 20, bottom: 52, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxMean = Math.max(
    100,
    Math.ceil((Math.max(...rows.map((r) => r.stats.meanMs ?? 0)) + 50) / 50) * 50
  );
  const yForValue = (val: number) => pad.top + plotH - (val / maxMean) * plotH;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxMean);
  const stepW = plotW / rows.length;
  const barW = Math.max(20, Math.min(54, stepW * 0.55));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          <p className="text-xs text-slate-500">
            Descriptive comparison across {rows.length} participants (non-diagnostic)
          </p>
        </div>
        <span className="text-[11px] text-slate-500">Unit: Milliseconds (ms)</span>
      </div>

      <div className="mt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke="#94a3b8" />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94a3b8"
          />

          {rows.map((r, idx) => {
            const center = pad.left + (idx + 0.5) * stepW;
            const mean = r.stats.meanMs as number;
            const y = yForValue(mean);
            return (
              <g key={r.participant.id}>
                <rect
                  x={center - barW / 2}
                  y={y}
                  width={barW}
                  height={height - pad.bottom - y}
                  rx={4}
                  fill="#173461"
                />
                <text
                  x={center}
                  y={y - 6}
                  textAnchor="middle"
                  className="fill-navy-900 font-mono text-[10px] font-semibold"
                >
                  {mean.toFixed(1)}
                </text>
                <text
                  x={center}
                  y={height - pad.bottom + 15}
                  textAnchor="middle"
                  className="fill-slate-700 font-mono text-[10px]"
                >
                  {r.participant.id}
                </text>
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Participant ID
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Mean Reaction Time (ms)
          </text>
        </svg>
      </div>
    </div>
  );
};

/* 5. Stroop Effect Congruent vs. Incongruent Comparison */
interface StroopChartProps {
  sessions: ExperimentSession[];
  title?: string;
}

export const StroopInterferenceChart: React.FC<StroopChartProps> = ({
  sessions,
  title = 'Stroop Effect: Congruent vs. Incongruent Mean RT',
}) => {
  const stroopSummary = calculateStroopStatistics(sessions);
  const cStats = stroopSummary.congruentStats;
  const iStats = stroopSummary.incongruentStats;

  if (!cStats.hasValidData && !iStats.hasValidData) {
    return (
      <EmptyChartState
        title={title}
        message="Complete a Stroop Effect session to compare congruent and incongruent mean reaction times."
      />
    );
  }

  const width = 560;
  const height = 270;
  const pad = { top: 28, right: 32, bottom: 48, left: 60 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const candidates = [
    cStats.meanMs !== null ? cStats.meanMs + (cStats.stdDevMs ?? 0) : 0,
    iStats.meanMs !== null ? iStats.meanMs + (iStats.stdDevMs ?? 0) : 0,
  ];
  const maxY = Math.max(200, Math.ceil((Math.max(...candidates) + 60) / 100) * 100);
  const yForValue = (val: number) => pad.top + plotH - (val / maxY) * plotH;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);

  const bars = [
    {
      label: `Congruent (n=${cStats.validCount})`,
      stats: cStats,
      color: '#0f2547',
      xCenter: pad.left + plotW * 0.3,
    },
    {
      label: `Incongruent (n=${iStats.validCount})`,
      stats: iStats,
      color: '#6d28d9',
      xCenter: pad.left + plotW * 0.7,
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 print-break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
          <p className="text-xs text-slate-500">
            Correct trials only · Whiskers show ±1 SD
          </p>
        </div>
        {stroopSummary.interferenceEffectMs !== null && (
          <span className="font-mono text-xs font-semibold text-violet-800">
            Interference: {stroopSummary.interferenceEffectMs >= 0 ? '+' : ''}
            {stroopSummary.interferenceEffectMs.toFixed(2)} ms
          </span>
        )}
      </div>

      <div className="mt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={height - pad.bottom} stroke="#94a3b8" />
          <line
            x1={pad.left}
            y1={height - pad.bottom}
            x2={width - pad.right}
            y2={height - pad.bottom}
            stroke="#94a3b8"
          />

          {bars.map((bar) => {
            const barW = 72;
            const mean = bar.stats.meanMs;
            const sd = bar.stats.stdDevMs ?? 0;

            return (
              <g key={bar.label}>
                <text
                  x={bar.xCenter}
                  y={height - pad.bottom + 18}
                  textAnchor="middle"
                  className="fill-slate-700 text-[11px] font-medium"
                >
                  {bar.label}
                </text>
                {mean !== null ? (
                  <>
                    <rect
                      x={bar.xCenter - barW / 2}
                      y={yForValue(mean)}
                      width={barW}
                      height={height - pad.bottom - yForValue(mean)}
                      rx={4}
                      fill={bar.color}
                    />
                    <line
                      x1={bar.xCenter}
                      y1={yForValue(mean + sd)}
                      x2={bar.xCenter}
                      y2={yForValue(Math.max(0, mean - sd))}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <line
                      x1={bar.xCenter - 8}
                      y1={yForValue(mean + sd)}
                      x2={bar.xCenter + 8}
                      y2={yForValue(mean + sd)}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <line
                      x1={bar.xCenter - 8}
                      y1={yForValue(Math.max(0, mean - sd))}
                      x2={bar.xCenter + 8}
                      y2={yForValue(Math.max(0, mean - sd))}
                      stroke="#334155"
                      strokeWidth={1.5}
                    />
                    <text
                      x={bar.xCenter}
                      y={yForValue(mean + sd) - 8}
                      textAnchor="middle"
                      className="fill-navy-900 font-mono text-[11px] font-semibold"
                    >
                      {mean.toFixed(2)} ms
                    </text>
                  </>
                ) : (
                  <text
                    x={bar.xCenter}
                    y={pad.top + plotH / 2}
                    textAnchor="middle"
                    className="fill-slate-400 text-[11px]"
                  >
                    No correct trials
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Stroop Trial Condition
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Mean Reaction Time (ms)
          </text>
        </svg>
      </div>
    </div>
  );
};
