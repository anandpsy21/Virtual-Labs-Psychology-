import {
  ExperimentSession,
  StatisticalSummary,
  ModalityComparisonResult,
  StroopAnalysisSummary,
} from '../types/lab';

export function calculateStatistics(
  validReactionTimes: number[],
  plannedTrials: number,
  falseStartCount: number
): StatisticalSummary {
  const validCount = validReactionTimes.length;
  const accuracyPct =
    plannedTrials > 0 ? (validCount / plannedTrials) * 100 : null;

  if (validCount === 0) {
    return {
      hasValidData: false,
      plannedTrials,
      validCount: 0,
      falseStartCount,
      meanMs: null,
      medianMs: null,
      minMs: null,
      maxMs: null,
      rangeMs: null,
      stdDevMs: null,
      accuracyPct,
    };
  }

  const sum = validReactionTimes.reduce((acc, val) => acc + val, 0);
  const meanMs = sum / validCount;

  const sorted = [...validReactionTimes].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianMs =
    sorted.length % 2 !== 0
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;

  const minMs = sorted[0];
  const maxMs = sorted[sorted.length - 1];
  const rangeMs = maxMs - minMs;

  const sumSquaredDeviations = validReactionTimes.reduce(
    (acc, val) => acc + Math.pow(val - meanMs, 2),
    0
  );
  const stdDevMs = Math.sqrt(sumSquaredDeviations / validCount);

  return {
    hasValidData: true,
    plannedTrials,
    validCount,
    falseStartCount,
    meanMs,
    medianMs,
    minMs,
    maxMs,
    rangeMs,
    stdDevMs,
    accuracyPct,
  };
}

export function calculateSessionStatistics(session: ExperimentSession): StatisticalSummary {
  return calculateStatistics(
    session.reactionTimesMs,
    session.plannedTrials,
    session.falseStarts
  );
}

export function calculateAggregateStatistics(sessions: ExperimentSession[]): StatisticalSummary {
  const allValidTimes = sessions.flatMap((s) => s.reactionTimesMs);
  const totalPlanned = sessions.reduce((acc, s) => acc + s.plannedTrials, 0);
  const totalFalseStarts = sessions.reduce((acc, s) => acc + s.falseStarts, 0);
  return calculateStatistics(allValidTimes, totalPlanned, totalFalseStarts);
}

export function calculateStroopStatistics(sessions: ExperimentSession[]): StroopAnalysisSummary {
  const stroopSessions = sessions.filter((s) => s.experimentType === 'stroop');
  const testTrials = stroopSessions.flatMap((s) =>
    s.trials.filter((t) => !t.isPractice)
  );

  const congruentTrials = testTrials.filter((t) => t.stroopCondition === 'congruent');
  const incongruentTrials = testTrials.filter((t) => t.stroopCondition === 'incongruent');

  const congruentCorrectRts = congruentTrials
    .filter((t) => t.outcome === 'valid' && t.isCorrect !== false && t.reactionTimeMs !== null)
    .map((t) => t.reactionTimeMs as number);

  const incongruentCorrectRts = incongruentTrials
    .filter((t) => t.outcome === 'valid' && t.isCorrect !== false && t.reactionTimeMs !== null)
    .map((t) => t.reactionTimeMs as number);

  const congruentErrors = congruentTrials.filter(
    (t) => t.outcome === 'incorrect' || t.isCorrect === false
  ).length;
  const incongruentErrors = incongruentTrials.filter(
    (t) => t.outcome === 'incorrect' || t.isCorrect === false
  ).length;

  const congruentStats = calculateStatistics(
    congruentCorrectRts,
    congruentTrials.length,
    congruentErrors
  );
  const incongruentStats = calculateStatistics(
    incongruentCorrectRts,
    incongruentTrials.length,
    incongruentErrors
  );

  const interferenceEffectMs =
    congruentStats.meanMs !== null && incongruentStats.meanMs !== null
      ? incongruentStats.meanMs - congruentStats.meanMs
      : null;

  const medianInterferenceMs =
    congruentStats.medianMs !== null && incongruentStats.medianMs !== null
      ? incongruentStats.medianMs - congruentStats.medianMs
      : null;

  const accuracyDifferencePct =
    congruentStats.accuracyPct !== null && incongruentStats.accuracyPct !== null
      ? congruentStats.accuracyPct - incongruentStats.accuracyPct
      : null;

  const totalPlanned = testTrials.length;
  const totalCorrect = congruentCorrectRts.length + incongruentCorrectRts.length;
  const overallAccuracyPct = totalPlanned > 0 ? (totalCorrect / totalPlanned) * 100 : null;

  return {
    congruentStats,
    incongruentStats,
    congruentErrors,
    incongruentErrors,
    interferenceEffectMs,
    medianInterferenceMs,
    accuracyDifferencePct,
    overallAccuracyPct,
  };
}

export function compareVisualAndAuditory(
  sessions: ExperimentSession[],
  participantIdFilter?: string
): ModalityComparisonResult {
  const scoped =
    participantIdFilter && participantIdFilter !== 'ALL'
      ? sessions.filter((s) => s.participantId === participantIdFilter)
      : sessions;

  const visualSessions = scoped.filter((s) => s.experimentType === 'visual');
  const auditorySessions = scoped.filter((s) => s.experimentType === 'auditory');

  const visualStats = calculateAggregateStatistics(visualSessions);
  const auditoryStats = calculateAggregateStatistics(auditorySessions);

  let meanDifferenceMs: number | null = null;
  let absoluteMeanDifferenceMs: number | null = null;

  if (visualStats.meanMs !== null && auditoryStats.meanMs !== null) {
    meanDifferenceMs = visualStats.meanMs - auditoryStats.meanMs;
    absoluteMeanDifferenceMs = Math.abs(meanDifferenceMs);
  }

  return {
    visualSessionCount: visualSessions.length,
    auditorySessionCount: auditorySessions.length,
    visualStats,
    auditoryStats,
    meanDifferenceMs,
    absoluteMeanDifferenceMs,
  };
}

export function formatMs(value: number | null | undefined, includeUnit = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  const formatted = value.toFixed(2);
  return includeUnit ? `${formatted} ms` : formatted;
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${value.toFixed(2)}%`;
}
