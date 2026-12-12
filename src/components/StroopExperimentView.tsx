import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Users,
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Brain,
} from 'lucide-react';
import {
  ExperimentSession,
  NavModuleId,
  Participant,
  StroopColorName,
  StroopCondition,
  TrialRecord,
} from '../types/lab';
import {
  exportSingleSessionCsv,
  exportSingleSessionJson,
  generateSessionId,
} from '../utils/storage';
import { calculateStroopStatistics, formatMs, formatPct } from '../utils/statistics';

interface StroopExperimentViewProps {
  participants: Participant[];
  activeParticipant: Participant | null;
  onSelectParticipant: (id: string) => void;
  onSessionComplete: (session: ExperimentSession) => void;
  onOpenSessionReport: (sessionId: string) => void;
  onNavigate: (module: NavModuleId) => void;
}

interface StroopStimulusSpec {
  word: StroopColorName;
  inkColor: StroopColorName;
  condition: StroopCondition;
}

type StroopPhase =
  | 'setup'
  | 'fixation'
  | 'stimulus'
  | 'feedback'
  | 'paused'
  | 'completed';

const STROOP_COLORS: Array<{
  name: StroopColorName;
  keyHint: string;
  textHex: string;
  btnClass: string;
}> = [
  {
    name: 'RED',
    keyHint: 'R',
    textHex: '#ef4444',
    btnClass: 'bg-red-600 hover:bg-red-700 text-white border-red-700',
  },
  {
    name: 'GREEN',
    keyHint: 'G',
    textHex: '#22c55e',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700',
  },
  {
    name: 'BLUE',
    keyHint: 'B',
    textHex: '#3b82f6',
    btnClass: 'bg-blue-600 hover:bg-blue-700 text-white border-blue-700',
  },
  {
    name: 'YELLOW',
    keyHint: 'Y',
    textHex: '#facc15',
    btnClass: 'bg-amber-400 hover:bg-amber-500 text-slate-950 border-amber-500',
  },
];

const COLOR_HEX_MAP: Record<StroopColorName, string> = {
  RED: '#ef4444',
  GREEN: '#22c55e',
  BLUE: '#3b82f6',
  YELLOW: '#facc15',
};

const PRACTICE_COUNT = 4;
const TEST_TRIAL_OPTIONS = [10, 20, 30, 40] as const;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildBalancedStroopSequence(totalCount: number): StroopStimulusSpec[] {
  const colorNames: StroopColorName[] = ['RED', 'GREEN', 'BLUE', 'YELLOW'];
  const half = Math.floor(totalCount / 2);
  const congruentCount = half;
  const incongruentCount = totalCount - half;

  const list: StroopStimulusSpec[] = [];

  for (let i = 0; i < congruentCount; i++) {
    const color = colorNames[i % colorNames.length];
    list.push({ word: color, inkColor: color, condition: 'congruent' });
  }

  for (let i = 0; i < incongruentCount; i++) {
    const inkColor = colorNames[i % colorNames.length];
    const otherWords = colorNames.filter((c) => c !== inkColor);
    const word = otherWords[(i + Math.floor(Math.random() * otherWords.length)) % otherWords.length];
    list.push({ word, inkColor, condition: 'incongruent' });
  }

  return shuffleArray(list);
}

export const StroopExperimentView: React.FC<StroopExperimentViewProps> = ({
  participants,
  activeParticipant,
  onSelectParticipant,
  onSessionComplete,
  onOpenSessionReport,
  onNavigate,
}) => {
  const [plannedTrials, setPlannedTrials] = useState<number>(20);
  const [phase, setPhase] = useState<StroopPhase>('setup');
  const [isPracticePhase, setIsPracticePhase] = useState<boolean>(true);
  const [currentTrialIdx, setCurrentTrialIdx] = useState<number>(0);
  const [currentStimulus, setCurrentStimulus] = useState<StroopStimulusSpec | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    rtMs: number;
    expected: StroopColorName;
    isPractice: boolean;
  } | null>(null);
  const [validCorrectCount, setValidCorrectCount] = useState<number>(0);
  const [errorCount, setErrorCount] = useState<number>(0);
  const [completedSession, setCompletedSession] = useState<ExperimentSession | null>(null);
  const [abortConfirmOpen, setAbortConfirmOpen] = useState<boolean>(false);

  const phaseRef = useRef<StroopPhase>('setup');
  const isPracticeRef = useRef<boolean>(true);
  const practiceSeqRef = useRef<StroopStimulusSpec[]>([]);
  const testSeqRef = useRef<StroopStimulusSpec[]>([]);
  const trialIdxRef = useRef<number>(0);
  const plannedTrialsRef = useRef<number>(20);
  const currentStimulusRef = useRef<StroopStimulusSpec | null>(null);
  const currentDelayRef = useRef<number>(750);
  const stimulusTriggerTimeRef = useRef<number | null>(null);
  const trialHandledRef = useRef<boolean>(false);
  const fixationTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const sessionIdRef = useRef<string>('');
  const sessionStartRef = useRef<string>('');
  const sessionSavedRef = useRef<boolean>(false);
  const trialsAccRef = useRef<TrialRecord[]>([]);
  const activeParticipantRef = useRef<Participant | null>(activeParticipant);

  useEffect(() => {
    activeParticipantRef.current = activeParticipant;
  }, [activeParticipant]);

  useEffect(() => {
    plannedTrialsRef.current = plannedTrials;
  }, [plannedTrials]);

  const clearTimers = useCallback(() => {
    if (fixationTimerRef.current !== null) {
      window.clearTimeout(fixationTimerRef.current);
      fixationTimerRef.current = null;
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useLayoutEffect(() => {
    if (phase === 'stimulus' && stimulusTriggerTimeRef.current === null) {
      stimulusTriggerTimeRef.current = performance.now();
    }
  }, [phase]);

  const finishSession = useCallback(() => {
    if (sessionSavedRef.current) return;
    sessionSavedRef.current = true;
    clearTimers();

    const participant = activeParticipantRef.current;
    const allTrials = [...trialsAccRef.current];
    const testTrials = allTrials.filter((t) => !t.isPractice);
    const correctRts = testTrials
      .filter((t) => t.outcome === 'valid' && t.isCorrect && t.reactionTimeMs !== null)
      .map((t) => t.reactionTimeMs as number);
    const incorrectCount = testTrials.filter((t) => t.outcome === 'incorrect' || !t.isCorrect).length;

    const newSession: ExperimentSession = {
      sessionId: sessionIdRef.current || generateSessionId('stroop'),
      participantId: participant ? participant.id : 'UNASSIGNED',
      participantLabel: participant ? participant.label : '',
      experimentType: 'stroop',
      startedAt: sessionStartRef.current || new Date().toISOString(),
      completedAt: new Date().toISOString(),
      plannedTrials: plannedTrialsRef.current,
      validResponses: correctRts.length,
      falseStarts: incorrectCount,
      reactionTimesMs: correctRts,
      trials: allTrials,
      completionStatus: 'Completed',
      hardwareNotes: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      },
    };

    phaseRef.current = 'completed';
    setPhase('completed');
    setCompletedSession(newSession);
    onSessionComplete(newSession);
  }, [clearTimers, onSessionComplete]);

  const startNextTrial = useCallback(() => {
    clearTimers();

    if (isPracticeRef.current && trialIdxRef.current >= practiceSeqRef.current.length) {
      isPracticeRef.current = false;
      setIsPracticePhase(false);
      trialIdxRef.current = 0;
      setCurrentTrialIdx(0);
    }

    if (!isPracticeRef.current && trialIdxRef.current >= testSeqRef.current.length) {
      finishSession();
      return;
    }

    const spec = isPracticeRef.current
      ? practiceSeqRef.current[trialIdxRef.current]
      : testSeqRef.current[trialIdxRef.current];

    currentStimulusRef.current = spec;
    setCurrentStimulus(spec);
    trialHandledRef.current = false;
    stimulusTriggerTimeRef.current = null;

    const delayMs = 600 + Math.random() * 400; // 600–1000 ms fixation foreperiod
    currentDelayRef.current = delayMs;

    phaseRef.current = 'fixation';
    setPhase('fixation');

    fixationTimerRef.current = window.setTimeout(() => {
      if (phaseRef.current !== 'fixation') return;
      rafRef.current = window.requestAnimationFrame(() => {
        if (phaseRef.current !== 'fixation') return;
        stimulusTriggerTimeRef.current = null;
        phaseRef.current = 'stimulus';
        setPhase('stimulus');
      });
    }, delayMs);
  }, [clearTimers, finishSession]);

  const handleColorResponse = useCallback(
    (selectedColor: StroopColorName) => {
      if (phaseRef.current !== 'stimulus' || trialHandledRef.current) return;
      const spec = currentStimulusRef.current;
      if (!spec) return;

      trialHandledRef.current = true;
      const responseTime = performance.now();
      const triggerTime = stimulusTriggerTimeRef.current ?? responseTime;
      const rtMs = Math.max(0, responseTime - triggerTime);
      clearTimers();

      const isCorrect = selectedColor === spec.inkColor;
      const practicing = isPracticeRef.current;
      const trialNumber = trialIdxRef.current + 1;

      const record: TrialRecord = {
        trialNumber,
        isPractice: practicing,
        delayMs: currentDelayRef.current,
        stimulusTriggerTimeMs: triggerTime,
        responseTimeMs: responseTime,
        reactionTimeMs: rtMs,
        outcome: isCorrect ? 'valid' : 'incorrect',
        timestampIso: new Date().toISOString(),
        stroopWord: spec.word,
        stroopInkColor: spec.inkColor,
        stroopCondition: spec.condition,
        participantResponse: selectedColor,
        isCorrect,
      };

      trialsAccRef.current.push(record);

      if (!practicing) {
        if (isCorrect) {
          setValidCorrectCount((c) => c + 1);
        } else {
          setErrorCount((c) => c + 1);
        }
      }

      setLastFeedback({
        isCorrect,
        rtMs,
        expected: spec.inkColor,
        isPractice: practicing,
      });

      trialIdxRef.current = trialNumber;
      setCurrentTrialIdx(trialNumber);

      phaseRef.current = 'feedback';
      setPhase('feedback');

      advanceTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'paused' || phaseRef.current === 'setup') return;
        startNextTrial();
      }, 750);
    },
    [clearTimers, startNextTrial]
  );

  // Keyboard response support: R, G, B, Y
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'stimulus' || e.repeat) return;
      const key = e.key.toUpperCase();
      if (key === 'R') {
        e.preventDefault();
        handleColorResponse('RED');
      } else if (key === 'G') {
        e.preventDefault();
        handleColorResponse('GREEN');
      } else if (key === 'B') {
        e.preventDefault();
        handleColorResponse('BLUE');
      } else if (key === 'Y') {
        e.preventDefault();
        handleColorResponse('YELLOW');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleColorResponse]);

  const handleStart = () => {
    if (!activeParticipant) return;
    if (phaseRef.current !== 'setup' && phaseRef.current !== 'completed') return;

    clearTimers();
    sessionIdRef.current = generateSessionId('stroop');
    sessionStartRef.current = new Date().toISOString();
    sessionSavedRef.current = false;

    practiceSeqRef.current = buildBalancedStroopSequence(PRACTICE_COUNT);
    testSeqRef.current = buildBalancedStroopSequence(plannedTrials);
    trialsAccRef.current = [];

    isPracticeRef.current = true;
    setIsPracticePhase(true);
    trialIdxRef.current = 0;
    setCurrentTrialIdx(0);
    setValidCorrectCount(0);
    setErrorCount(0);
    setLastFeedback(null);
    setCompletedSession(null);
    setAbortConfirmOpen(false);

    startNextTrial();
  };

  const handlePause = () => {
    if (phaseRef.current === 'fixation' || phaseRef.current === 'stimulus' || phaseRef.current === 'feedback') {
      clearTimers();
      phaseRef.current = 'paused';
      setPhase('paused');
    }
  };

  const handleResume = () => {
    if (phaseRef.current !== 'paused') return;
    startNextTrial();
  };

  const handleAbort = () => {
    clearTimers();
    phaseRef.current = 'setup';
    setPhase('setup');
    setAbortConfirmOpen(false);
    trialsAccRef.current = [];
    sessionSavedRef.current = false;
  };

  const isRunning = phase !== 'setup' && phase !== 'completed';
  const stroopSummary = completedSession ? calculateStroopStatistics([completedSession]) : null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Cognitive Psychology Module · Selective Attention &amp; Interference
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Stroop Effect Cognitive Experiment
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Identify the <strong>ink color</strong> of each displayed color word while ignoring the
          written word meaning. Compares congruent and incongruent trials to quantify the Stroop
          interference effect.
        </p>
      </div>

      {/* Participant Selector */}
      {phase === 'setup' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-navy-900">
                  1. Active Participant Assignment
                </h2>
                <p className="text-xs text-slate-600">
                  Link congruent and incongruent trial data to a registered Participant ID.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {participants.length > 0 ? (
                <select
                  aria-label="Select participant for Stroop experiment"
                  value={activeParticipant?.id || ''}
                  onChange={(e) => onSelectParticipant(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
                >
                  <option value="" disabled>
                    Select participant ID...
                  </option>
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id}
                      {p.label ? ` — ${p.label}` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('participants')}
                  className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
                >
                  Register First Participant
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('participants')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Manage Participants
              </button>
            </div>
          </div>

          {!activeParticipant && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Select or register a Participant ID before starting the Stroop experiment.</span>
            </div>
          )}
        </section>
      )}

      {/* Live Telemetry Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Current Phase</p>
          <p className="mt-1 text-xs font-semibold text-navy-900">
            {phase === 'setup'
              ? 'Ready'
              : phase === 'completed'
              ? 'Completed'
              : isPracticePhase
              ? `Practice (${Math.min(currentTrialIdx + 1, PRACTICE_COUNT)}/${PRACTICE_COUNT})`
              : `Test Trial (${Math.min(currentTrialIdx + 1, plannedTrials)}/${plannedTrials})`}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Correct Test Trials</p>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
            {validCorrectCount} / {plannedTrials}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Classification Errors</p>
          <p className="mt-1 font-mono text-sm font-semibold text-rose-700 tabular-nums">
            {errorCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Last Trial RT</p>
          <p className="mt-1 font-mono text-sm font-semibold text-violet-800 tabular-nums">
            {lastFeedback ? `${lastFeedback.rtMs.toFixed(2)} ms` : '—'}
          </p>
        </div>
      </section>

      {/* Setup Panel */}
      {phase === 'setup' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                2. Stroop Task Instructions &amp; Procedure
              </h2>
              <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal list-inside">
                <li>
                  On each trial, a fixation cross (<code className="font-mono">+</code>) is followed
                  by a color word (<span className="font-mono">RED, GREEN, BLUE, YELLOW</span>).
                </li>
                <li>
                  Name the <strong>INK COLOR</strong> of the word—do <strong>not</strong> read the
                  written word itself.
                </li>
                <li>
                  <strong>Congruent trial:</strong> word and ink match (e.g.,{' '}
                  <span className="font-bold text-blue-600">BLUE</span>).{' '}
                  <strong>Incongruent trial:</strong> word and ink conflict (e.g.,{' '}
                  <span className="font-bold text-red-600">BLUE</span> → answer{' '}
                  <strong>RED</strong>).
                </li>
                <li>
                  Respond using the on-screen color buttons or keyboard keys{' '}
                  <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-xs">R</kbd>,{' '}
                  <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-xs">G</kbd>,{' '}
                  <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-xs">B</kbd>,{' '}
                  <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-xs">Y</kbd>.
                </li>
                <li>
                  Sessions start with <strong>{PRACTICE_COUNT} practice trials</strong> (excluded from
                  test statistics) followed by an equal split of congruent and incongruent test trials.
                </li>
              </ol>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Select Balanced Test Trials (50% Congruent / 50% Incongruent)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TEST_TRIAL_OPTIONS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPlannedTrials(count)}
                    className={`rounded-lg border px-4 py-2 font-mono text-sm font-semibold transition-colors ${
                      plannedTrials === count
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {count} Trials
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={!activeParticipant}
                onClick={handleStart}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Play className="h-4 w-4" />
                <span>START STROOP EXPERIMENT</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-900 p-6 text-white flex flex-col items-center justify-center min-h-[300px] text-center space-y-5">
            <Brain className="h-10 w-10 text-violet-300" />
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wider text-slate-400">Example Incongruent Stimulus</p>
              <p className="font-display text-4xl font-extrabold tracking-wide text-emerald-400">
                RED
              </p>
              <p className="text-xs text-slate-300 max-w-xs">
                The word says &ldquo;RED&rdquo;, but the ink color is green — correct response is{' '}
                <strong className="text-emerald-300">GREEN [G]</strong>.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Active Stroop Apparatus */}
      {isRunning && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono font-semibold text-navy-900">
                {isPracticePhase ? 'PRACTICE PHASE (Excluded)' : 'RECORDING STROOP TEST TRIALS'}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">
                Participant: <strong className="font-mono">{activeParticipant?.id}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              {phase === 'paused' ? (
                <button
                  type="button"
                  onClick={handleResume}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Play className="h-3.5 w-3.5" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </button>
              )}

              {!abortConfirmOpen ? (
                <button
                  type="button"
                  onClick={() => setAbortConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <Square className="h-3.5 w-3.5" />
                  Abort
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleAbort}
                    className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Confirm Abort
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbortConfirmOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-950 px-6 py-12 min-h-[340px] flex flex-col items-center justify-center text-center">
            {phase === 'fixation' && (
              <p className="font-mono text-5xl font-bold text-slate-400 select-none">+</p>
            )}

            {phase === 'stimulus' && currentStimulus && (
              <div className="space-y-8 w-full max-w-xl">
                <p
                  className="font-display text-5xl sm:text-6xl font-extrabold tracking-wider select-none"
                  style={{ color: COLOR_HEX_MAP[currentStimulus.inkColor] }}
                >
                  {currentStimulus.word}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                  {STROOP_COLORS.map((btn) => (
                    <button
                      key={btn.name}
                      type="button"
                      onPointerDown={() => handleColorResponse(btn.name)}
                      className={`rounded-xl border px-4 py-3.5 font-display text-sm font-bold shadow-xs transition-transform active:scale-[0.98] ${btn.btnClass}`}
                    >
                      <span>{btn.name}</span>
                      <span className="ml-1.5 font-mono text-xs opacity-80">[{btn.keyHint}]</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {phase === 'feedback' && lastFeedback && (
              <div className="space-y-2">
                <p
                  className={`font-display text-lg font-bold ${
                    lastFeedback.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {lastFeedback.isCorrect
                    ? `Correct · ${lastFeedback.rtMs.toFixed(2)} ms`
                    : `Incorrect — Ink Color was ${lastFeedback.expected}`}
                </p>
                <p className="text-xs text-slate-400">
                  {lastFeedback.isPractice
                    ? 'Practice trial (excluded from statistics)'
                    : 'Preparing next stimulus...'}
                </p>
              </div>
            )}

            {phase === 'paused' && (
              <div className="space-y-2">
                <p className="font-display text-xl font-bold text-white">Stroop Session Paused</p>
                <p className="text-xs text-slate-300">Click Resume above to continue.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Completion Screen with Interference Effect Analysis */}
      {phase === 'completed' && completedSession && stroopSummary && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                Session Saved Locally · {completedSession.sessionId}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-navy-900">
                Stroop Color-Word Interference Session Complete
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Participant: <strong className="font-mono">{completedSession.participantId}</strong> ·{' '}
                {new Date(completedSession.completedAt).toLocaleString()}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenSessionReport(completedSession.sessionId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                View Full Report
              </button>
              <button
                type="button"
                onClick={() => exportSingleSessionCsv(completedSession)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={() => exportSingleSessionJson(completedSession)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  phaseRef.current = 'setup';
                  setPhase('setup');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-violet-300 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-800 hover:bg-violet-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Session
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Congruent Mean RT (Correct)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-navy-900 tabular-nums">
                {formatMs(stroopSummary.congruentStats.meanMs, true)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Accuracy {formatPct(stroopSummary.congruentStats.accuracyPct)} · SD{' '}
                {formatMs(stroopSummary.congruentStats.stdDevMs, true)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Incongruent Mean RT (Correct)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-violet-800 tabular-nums">
                {formatMs(stroopSummary.incongruentStats.meanMs, true)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Accuracy {formatPct(stroopSummary.incongruentStats.accuracyPct)} · SD{' '}
                {formatMs(stroopSummary.incongruentStats.stdDevMs, true)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-navy-900 p-4 text-white">
              <p className="text-xs font-medium text-violet-200">
                Stroop Interference Effect (Incongruent − Congruent)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                {stroopSummary.interferenceEffectMs !== null
                  ? `${stroopSummary.interferenceEffectMs >= 0 ? '+' : ''}${stroopSummary.interferenceEffectMs.toFixed(2)} ms`
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Overall Accuracy {formatPct(stroopSummary.overallAccuracyPct)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Trial #</th>
                  <th className="px-3 py-2 font-semibold">Phase</th>
                  <th className="px-3 py-2 font-semibold">Condition</th>
                  <th className="px-3 py-2 font-semibold">Word</th>
                  <th className="px-3 py-2 font-semibold">Ink Color</th>
                  <th className="px-3 py-2 font-semibold">Response</th>
                  <th className="px-3 py-2 font-semibold">RT (ms)</th>
                  <th className="px-3 py-2 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {completedSession.trials.map((t, idx) => (
                  <tr
                    key={`${t.isPractice ? 'p' : 't'}-${t.trialNumber}-${idx}`}
                    className={t.isPractice ? 'bg-slate-50/70 text-slate-500' : 'bg-white'}
                  >
                    <td className="px-3 py-2 font-mono">{t.isPractice ? `P${t.trialNumber}` : t.trialNumber}</td>
                    <td className="px-3 py-2">{t.isPractice ? 'Practice' : 'Test'}</td>
                    <td className="px-3 py-2 capitalize">{t.stroopCondition}</td>
                    <td className="px-3 py-2 font-mono">{t.stroopWord}</td>
                    <td className="px-3 py-2 font-mono">{t.stroopInkColor}</td>
                    <td className="px-3 py-2 font-mono">{t.participantResponse}</td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {t.reactionTimeMs !== null ? t.reactionTimeMs.toFixed(2) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {t.isCorrect ? (
                        <span className="font-medium text-emerald-700">Correct</span>
                      ) : (
                        <span className="font-medium text-rose-700">Incorrect</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
