import {
  ExperimentSession,
  ExperimentType,
  Participant,
  RemoteSyncSettings,
} from '../types/lab';
import {
  calculateSessionStatistics,
  calculateStroopStatistics,
  formatMs,
  formatPct,
} from './statistics';

const PARTICIPANTS_KEY = 'bnmu_vpl_participants_v1';
const SESSIONS_KEY = 'bnmu_vpl_sessions_v1';
const ACTIVE_PARTICIPANT_KEY = 'bnmu_vpl_active_participant_v1';
const SYNC_SETTINGS_KEY = 'bnmu_vpl_sync_settings_v1';

export const DEFAULT_SYNC_SETTINGS: RemoteSyncSettings = {
  enabled: false,
  endpointUrl: '',
  httpMethod: 'POST',
  autoSyncOnComplete: false,
  includeParticipantDemographics: false,
  lastSyncAt: null,
  lastSyncStatus: null,
};

export function loadParticipants(): Participant[] {
  try {
    const raw = localStorage.getItem(PARTICIPANTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveParticipants(participants: Participant[]): void {
  localStorage.setItem(PARTICIPANTS_KEY, JSON.stringify(participants));
}

export function loadSessions(): ExperimentSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ExperimentSession[]): void {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export function loadActiveParticipantId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PARTICIPANT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveParticipantId(id: string | null): void {
  if (id) {
    localStorage.setItem(ACTIVE_PARTICIPANT_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_PARTICIPANT_KEY);
  }
}

export function loadSyncSettings(): RemoteSyncSettings {
  try {
    const raw = localStorage.getItem(SYNC_SETTINGS_KEY);
    if (!raw) return DEFAULT_SYNC_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SYNC_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SYNC_SETTINGS;
  }
}

export function saveSyncSettings(settings: RemoteSyncSettings): void {
  localStorage.setItem(SYNC_SETTINGS_KEY, JSON.stringify(settings));
}

export function isValidHttpUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateSessionId(type: ExperimentType): string {
  const prefix = type === 'visual' ? 'VRT' : type === 'auditory' ? 'ART' : 'STR';
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const timePart = `${String(now.getHours()).padStart(2, '0')}${String(
    now.getMinutes()
  ).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${datePart}-${timePart}-${randPart}`;
}

export function formatExperimentTypeName(type: ExperimentType): string {
  if (type === 'visual') return 'Visual Reaction Time';
  if (type === 'auditory') return 'Auditory Reaction Time';
  return 'Stroop Color-Word Interference';
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerJsonDownload(filename: string, payload: unknown): void {
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSingleSessionCsv(session: ExperimentSession): void {
  const stats = calculateSessionStatistics(session);
  const isStroop = session.experimentType === 'stroop';
  const stroopStats = isStroop ? calculateStroopStatistics([session]) : null;
  const lines: string[] = [];

  lines.push('VIRTUAL PSYCHOLOGY LABORATORY - MEASUREMENT OF HUMAN REACTION TIME');
  lines.push('University Department of Psychology, B.N. Mandal University, Madhepura, Bihar, India');
  lines.push('');
  lines.push(['Session ID', session.sessionId].map(escapeCsvCell).join(','));
  lines.push(['Participant ID', session.participantId].map(escapeCsvCell).join(','));
  lines.push(['Participant Label', session.participantLabel || 'Anonymous'].map(escapeCsvCell).join(','));
  lines.push(['Experiment Type', formatExperimentTypeName(session.experimentType)].map(escapeCsvCell).join(','));
  lines.push(['Completed At', new Date(session.completedAt).toLocaleString()].map(escapeCsvCell).join(','));
  lines.push(['Planned Test Trials', session.plannedTrials].map(escapeCsvCell).join(','));
  lines.push(['Valid Responses', session.validResponses].map(escapeCsvCell).join(','));
  lines.push(['False Starts / Errors', session.falseStarts].map(escapeCsvCell).join(','));
  lines.push(['Arithmetic Mean (ms)', formatMs(stats.meanMs)].map(escapeCsvCell).join(','));
  lines.push(['Median (ms)', formatMs(stats.medianMs)].map(escapeCsvCell).join(','));
  lines.push(['Minimum (ms)', formatMs(stats.minMs)].map(escapeCsvCell).join(','));
  lines.push(['Maximum (ms)', formatMs(stats.maxMs)].map(escapeCsvCell).join(','));
  lines.push(['Range (ms)', formatMs(stats.rangeMs)].map(escapeCsvCell).join(','));
  lines.push(['Population SD (ms)', formatMs(stats.stdDevMs)].map(escapeCsvCell).join(','));
  lines.push(['Accuracy (%)', formatPct(stats.accuracyPct)].map(escapeCsvCell).join(','));

  if (stroopStats) {
    lines.push(['Congruent Mean RT (ms)', formatMs(stroopStats.congruentStats.meanMs)].map(escapeCsvCell).join(','));
    lines.push(['Incongruent Mean RT (ms)', formatMs(stroopStats.incongruentStats.meanMs)].map(escapeCsvCell).join(','));
    lines.push(['Stroop Interference Effect (ms)', formatMs(stroopStats.interferenceEffectMs)].map(escapeCsvCell).join(','));
  }

  lines.push('');
  if (isStroop) {
    lines.push(
      [
        'Trial Number',
        'Phase',
        'Condition',
        'Word Text',
        'Ink Color',
        'Participant Response',
        'Correct',
        'Fixation Delay (ms)',
        'Measured Reaction Time (ms)',
        'Outcome',
        'Recorded At',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    for (const trial of session.trials) {
      lines.push(
        [
          trial.trialNumber,
          trial.isPractice ? 'Practice (Excluded)' : 'Test',
          trial.stroopCondition ?? '',
          trial.stroopWord ?? '',
          trial.stroopInkColor ?? '',
          trial.participantResponse ?? '',
          trial.isCorrect !== undefined ? (trial.isCorrect ? 'Yes' : 'No') : '',
          trial.delayMs.toFixed(0),
          trial.reactionTimeMs !== null ? trial.reactionTimeMs.toFixed(2) : '',
          trial.outcome,
          trial.timestampIso,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  } else {
    lines.push(
      [
        'Trial Number',
        'Phase',
        'Waiting Delay (ms)',
        'Stimulus Trigger Time (ms)',
        'Response Timestamp (ms)',
        'Measured Reaction Time (ms)',
        'Outcome',
        'Recorded At',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    for (const trial of session.trials) {
      lines.push(
        [
          trial.trialNumber,
          trial.isPractice ? 'Practice (Excluded)' : 'Test',
          trial.delayMs.toFixed(0),
          trial.stimulusTriggerTimeMs !== null ? trial.stimulusTriggerTimeMs.toFixed(2) : '',
          trial.responseTimeMs !== null ? trial.responseTimeMs.toFixed(2) : '',
          trial.reactionTimeMs !== null ? trial.reactionTimeMs.toFixed(2) : '',
          trial.outcome === 'valid' ? 'Valid' : 'False Start',
          trial.timestampIso,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  triggerCsvDownload(`${session.sessionId}_report.csv`, lines.join('\r\n'));
}

export function exportAllSessionsCsv(sessions: ExperimentSession[]): void {
  const headers = [
    'Session ID',
    'Participant ID',
    'Participant Label',
    'Experiment Type',
    'Completed At',
    'Completion Status',
    'Planned Trials',
    'Valid Responses',
    'False Starts / Errors',
    'Mean RT (ms)',
    'Median RT (ms)',
    'Min RT (ms)',
    'Max RT (ms)',
    'Range (ms)',
    'Population SD (ms)',
    'Accuracy (%)',
    'Stroop Interference (ms)',
    'Valid Trial Reaction Times (ms)',
  ];

  const rows = sessions.map((s) => {
    const stats = calculateSessionStatistics(s);
    const stroopInterference =
      s.experimentType === 'stroop'
        ? formatMs(calculateStroopStatistics([s]).interferenceEffectMs)
        : '';

    return [
      s.sessionId,
      s.participantId,
      s.participantLabel || 'Anonymous',
      formatExperimentTypeName(s.experimentType),
      new Date(s.completedAt).toISOString(),
      s.completionStatus,
      s.plannedTrials,
      s.validResponses,
      s.falseStarts,
      formatMs(stats.meanMs),
      formatMs(stats.medianMs),
      formatMs(stats.minMs),
      formatMs(stats.maxMs),
      formatMs(stats.rangeMs),
      formatMs(stats.stdDevMs),
      formatPct(stats.accuracyPct),
      stroopInterference,
      s.reactionTimesMs.map((t) => t.toFixed(2)).join('; '),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`BNMU_Psychology_Lab_All_Sessions_${dateStamp}.csv`, csvContent);
}

export function buildSingleSessionJsonPayload(session: ExperimentSession) {
  const stats = calculateSessionStatistics(session);
  const stroopAnalysis =
    session.experimentType === 'stroop' ? calculateStroopStatistics([session]) : null;

  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    institution: {
      name: 'B.N. Mandal University, Madhepura, Bihar, India',
      department: 'University Department of Psychology',
      application: 'Virtual Psychology Laboratory',
    },
    session,
    statisticalSummary: stats,
    ...(stroopAnalysis ? { stroopInterferenceAnalysis: stroopAnalysis } : {}),
  };
}

export function exportSingleSessionJson(session: ExperimentSession): void {
  const payload = buildSingleSessionJsonPayload(session);
  triggerJsonDownload(`${session.sessionId}_report.json`, payload);
}

export function buildAllSessionsJsonPayload(
  sessions: ExperimentSession[],
  participants: Participant[],
  includeDemographics = true
) {
  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    institution: {
      name: 'B.N. Mandal University, Madhepura, Bihar, India',
      department: 'University Department of Psychology',
      application: 'Virtual Psychology Laboratory',
    },
    totalParticipants: participants.length,
    totalSessions: sessions.length,
    participants: includeDemographics
      ? participants
      : participants.map((p) => ({ id: p.id, experimentDate: p.experimentDate })),
    sessions: sessions.map((s) => ({
      ...s,
      statisticalSummary: calculateSessionStatistics(s),
      ...(s.experimentType === 'stroop'
        ? { stroopInterferenceAnalysis: calculateStroopStatistics([s]) }
        : {}),
    })),
  };
}

export function exportAllSessionsJson(
  sessions: ExperimentSession[],
  participants: Participant[]
): void {
  const payload = buildAllSessionsJsonPayload(sessions, participants, true);
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerJsonDownload(`BNMU_Psychology_Lab_All_Sessions_${dateStamp}.json`, payload);
}

export async function pushSessionsToRemoteEndpoint(
  settings: RemoteSyncSettings,
  sessions: ExperimentSession[],
  participants: Participant[]
): Promise<{ ok: boolean; statusText: string }> {
  if (!settings.endpointUrl || !isValidHttpUrl(settings.endpointUrl)) {
    return { ok: false, statusText: 'Invalid or missing HTTP/HTTPS endpoint URL.' };
  }

  const payload = buildAllSessionsJsonPayload(
    sessions,
    participants,
    settings.includeParticipantDemographics
  );

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(settings.endpointUrl.trim(), {
      method: settings.httpMethod,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);
    if (!response.ok) {
      return {
        ok: false,
        statusText: `Server responded with HTTP ${response.status} ${response.statusText}`,
      };
    }
    return {
      ok: true,
      statusText: `Synced ${sessions.length} session(s) successfully (HTTP ${response.status}).`,
    };
  } catch (err) {
    window.clearTimeout(timeout);
    const message = err instanceof Error ? err.message : 'Network or CORS error';
    return { ok: false, statusText: `Sync failed: ${message}` };
  }
}
