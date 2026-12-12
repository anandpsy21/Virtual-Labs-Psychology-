export type NavModuleId =
  | 'dashboard'
  | 'theory'
  | 'objectives'
  | 'instructions'
  | 'participants'
  | 'visual-experiment'
  | 'auditory-experiment'
  | 'stroop-experiment'
  | 'statistics'
  | 'comparison'
  | 'history'
  | 'reports'
  | 'settings'
  | 'about';

export type GenderOption =
  | 'Female'
  | 'Male'
  | 'Non-binary'
  | 'Prefer not to say'
  | '';

export interface Participant {
  id: string;
  label: string;
  age: string;
  gender: GenderOption;
  experimentDate: string;
  remarks: string;
  createdAt: string;
  updatedAt: string;
}

export type ExperimentType = 'visual' | 'auditory' | 'stroop';

export type StroopColorName = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW';
export type StroopCondition = 'congruent' | 'incongruent';

export type TrialOutcome = 'valid' | 'false_start' | 'incorrect';

export interface TrialRecord {
  trialNumber: number;
  isPractice: boolean;
  delayMs: number;
  stimulusTriggerTimeMs: number | null;
  responseTimeMs: number | null;
  reactionTimeMs: number | null;
  outcome: TrialOutcome;
  timestampIso: string;
  // Optional Stroop-specific trial fields
  stroopWord?: StroopColorName;
  stroopInkColor?: StroopColorName;
  stroopCondition?: StroopCondition;
  participantResponse?: StroopColorName | null;
  isCorrect?: boolean;
}

export type SessionCompletionStatus = 'Completed' | 'Aborted';

export interface ExperimentSession {
  sessionId: string;
  participantId: string;
  participantLabel: string;
  experimentType: ExperimentType;
  startedAt: string;
  completedAt: string;
  plannedTrials: number;
  validResponses: number;
  falseStarts: number;
  reactionTimesMs: number[];
  trials: TrialRecord[];
  completionStatus: SessionCompletionStatus;
  hardwareNotes?: {
    userAgent: string;
    audioSampleRate?: number;
    audioOutputLatencyMs?: number | null;
  };
}

export interface StatisticalSummary {
  hasValidData: boolean;
  plannedTrials: number;
  validCount: number;
  falseStartCount: number;
  meanMs: number | null;
  medianMs: number | null;
  minMs: number | null;
  maxMs: number | null;
  rangeMs: number | null;
  stdDevMs: number | null;
  accuracyPct: number | null;
}

export interface StroopAnalysisSummary {
  congruentStats: StatisticalSummary;
  incongruentStats: StatisticalSummary;
  congruentErrors: number;
  incongruentErrors: number;
  interferenceEffectMs: number | null; // Incongruent Mean - Congruent Mean
  medianInterferenceMs: number | null; // Incongruent Median - Congruent Median
  accuracyDifferencePct: number | null; // Congruent Accuracy - Incongruent Accuracy
  overallAccuracyPct: number | null;
}

export interface ModalityComparisonResult {
  visualSessionCount: number;
  auditorySessionCount: number;
  visualStats: StatisticalSummary;
  auditoryStats: StatisticalSummary;
  meanDifferenceMs: number | null;
  absoluteMeanDifferenceMs: number | null;
}

export interface RemoteSyncSettings {
  enabled: boolean;
  endpointUrl: string;
  httpMethod: 'POST' | 'PUT';
  autoSyncOnComplete: boolean;
  includeParticipantDemographics: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
}
