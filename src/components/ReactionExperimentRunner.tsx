import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Volume2,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Users,
  FileSpreadsheet,
  GitCompare,
} from 'lucide-react';
import {
  ExperimentSession,
  ExperimentType,
  NavModuleId,
  Participant,
  TrialRecord,
} from '../types/lab';
import { labAudioEngine, AudioDiagnostics } from '../utils/audioEngine';
import {
  generateSessionId,
  exportSingleSessionCsv,
  exportSingleSessionJson,
} from '../utils/storage';
import { calculateSessionStatistics, formatMs, formatPct } from '../utils/statistics';

interface ReactionExperimentRunnerProps {
  mode: ExperimentType;
  participants: Participant[];
  activeParticipant: Participant | null;
  onSelectParticipant: (id: string) => void;
  onSessionComplete: (session: ExperimentSession) => void;
  onOpenSessionReport: (sessionId: string) => void;
  onNavigate: (module: NavModuleId) => void;
}

type ExperimentPhase =
  | 'setup'
  | 'waiting'
  | 'stimulus'
  | 'trial_result'
  | 'false_start'
  | 'paused'
  | 'completed';

const PRACTICE_TRIAL_COUNT = 2;
const TRIAL_OPTIONS = [5, 10, 15, 20] as const;

export const ReactionExperimentRunner: React.FC<ReactionExperimentRunnerProps> = ({
  mode,
  participants,
  activeParticipant,
  onSelectParticipant,
  onSessionComplete,
  onOpenSessionReport,
  onNavigate,
}) => {
  const isVisual = mode === 'visual';

  const [plannedTrials, setPlannedTrials] = useState<number>(10);
  const [phase, setPhase] = useState<ExperimentPhase>('setup');
  const [practiceCompleted, setPracticeCompleted] = useState<number>(0);
  const [testIndex, setTestIndex] = useState<number>(0); // 0-based completed/current test trial index
  const [validCount, setValidCount] = useState<number>(0);
  const [falseStartCount, setFalseStartCount] = useState<number>(0);
  const [lastRtMs, setLastRtMs] = useState<number | null>(null);
  const [lastTrialWasPractice, setLastTrialWasPractice] = useState<boolean>(false);
  const [recordedTrials, setRecordedTrials] = useState<TrialRecord[]>([]);
  const [completedSession, setCompletedSession] = useState<ExperimentSession | null>(null);
  const [abortConfirmOpen, setAbortConfirmOpen] = useState<boolean>(false);

  // Audio calibration state for Auditory mode
  const [audioDiag, setAudioDiag] = useState<AudioDiagnostics>(() =>
    labAudioEngine.getDiagnostics()
  );
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioTested, setAudioTested] = useState<boolean>(false);

  // Synchronous refs to guarantee timing integrity and prevent double responses or duplicate sessions
  const phaseRef = useRef<ExperimentPhase>('setup');
  const isPracticeRef = useRef<boolean>(true);
  const practiceCompletedRef = useRef<number>(0);
  const testIndexRef = useRef<number>(0);
  const plannedTrialsRef = useRef<number>(10);
  const trialHandledRef = useRef<boolean>(false);
  const stimulusTriggerTimeRef = useRef<number | null>(null);
  const currentDelayMsRef = useRef<number>(0);
  const waitingTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const sessionStartedAtRef = useRef<string>('');
  const sessionIdRef = useRef<string>('');
  const sessionSavedRef = useRef<boolean>(false);
  const activeParticipantRef = useRef<Participant | null>(activeParticipant);
  const trialsAccumulatorRef = useRef<TrialRecord[]>([]);

  useEffect(() => {
    activeParticipantRef.current = activeParticipant;
  }, [activeParticipant]);

  useEffect(() => {
    plannedTrialsRef.current = plannedTrials;
  }, [plannedTrials]);

  const clearAllTimers = useCallback(() => {
    if (waitingTimerRef.current !== null) {
      window.clearTimeout(waitingTimerRef.current);
      waitingTimerRef.current = null;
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

  // Reset apparatus cleanly when switching between Visual and Auditory modes
  useEffect(() => {
    clearAllTimers();
    phaseRef.current = 'setup';
    setPhase('setup');
    setPracticeCompleted(0);
    setTestIndex(0);
    setValidCount(0);
    setFalseStartCount(0);
    setLastRtMs(null);
    setRecordedTrials([]);
    setCompletedSession(null);
    setAbortConfirmOpen(false);
    trialsAccumulatorRef.current = [];
    sessionSavedRef.current = false;
    setAudioDiag(labAudioEngine.getDiagnostics());
  }, [mode, clearAllTimers]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // For Visual Stimulus: capture exact paint-aligned timestamp right when the green circle commits
  useLayoutEffect(() => {
    if (isVisual && phase === 'stimulus' && stimulusTriggerTimeRef.current === null) {
      stimulusTriggerTimeRef.current = performance.now();
    }
  }, [isVisual, phase]);

  const finishExperimentSession = useCallback(() => {
    if (sessionSavedRef.current) return;
    sessionSavedRef.current = true;
    clearAllTimers();

    const participant = activeParticipantRef.current;
    const allTrials = [...trialsAccumulatorRef.current];
    const testTrialsOnly = allTrials.filter((t) => !t.isPractice);
    const validRts = testTrialsOnly
      .filter((t) => t.outcome === 'valid' && t.reactionTimeMs !== null)
      .map((t) => t.reactionTimeMs as number);
    const falseStarts = testTrialsOnly.filter((t) => t.outcome === 'false_start').length;
    const diag = labAudioEngine.getDiagnostics();

    const newSession: ExperimentSession = {
      sessionId: sessionIdRef.current || generateSessionId(mode),
      participantId: participant ? participant.id : 'UNASSIGNED',
      participantLabel: participant ? participant.label : '',
      experimentType: mode,
      startedAt: sessionStartedAtRef.current || new Date().toISOString(),
      completedAt: new Date().toISOString(),
      plannedTrials: plannedTrialsRef.current,
      validResponses: validRts.length,
      falseStarts,
      reactionTimesMs: validRts,
      trials: allTrials,
      completionStatus: 'Completed',
      hardwareNotes: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        audioSampleRate: mode === 'auditory' ? diag.sampleRate ?? undefined : undefined,
        audioOutputLatencyMs: mode === 'auditory' ? diag.outputLatencyMs : undefined,
      },
    };

    phaseRef.current = 'completed';
    setPhase('completed');
    setCompletedSession(newSession);
    onSessionComplete(newSession);
  }, [clearAllTimers, mode, onSessionComplete]);

  const startNextTrial = useCallback(() => {
    clearAllTimers();

    // Check if all test trials are finished
    if (!isPracticeRef.current && testIndexRef.current >= plannedTrialsRef.current) {
      finishExperimentSession();
      return;
    }

    trialHandledRef.current = false;
    stimulusTriggerTimeRef.current = null;
    const delayMs = 1500 + Math.random() * 2500; // Fresh random interval: 1500–4000 ms
    currentDelayMsRef.current = delayMs;

    phaseRef.current = 'waiting';
    setPhase('waiting');

    waitingTimerRef.current = window.setTimeout(async () => {
      if (phaseRef.current !== 'waiting') return;

      if (isVisual) {
        rafRef.current = window.requestAnimationFrame(() => {
          if (phaseRef.current !== 'waiting') return;
          stimulusTriggerTimeRef.current = null; // Will be set synchronously in useLayoutEffect on stimulus render
          phaseRef.current = 'stimulus';
          setPhase('stimulus');
        });
      } else {
        const ready = await labAudioEngine.ensureRunning();
        if (!ready || phaseRef.current !== 'waiting') {
          setAudioError('Audio context was interrupted. Please re-initialize audio.');
          return;
        }
        const triggered = labAudioEngine.triggerStimulusTone(1000, 0.16);
        if (!triggered) {
          setAudioError('Unable to play tone. Check browser audio permissions.');
          return;
        }
        stimulusTriggerTimeRef.current = triggered.stimulusTriggerTimeMs;
        phaseRef.current = 'stimulus';
        setPhase('stimulus');
      }
    }, delayMs);
  }, [clearAllTimers, finishExperimentSession, isVisual]);

  const scheduleNextAfterPause = useCallback(
    (delayBeforeNextMs: number) => {
      advanceTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'paused' || phaseRef.current === 'setup') return;

        if (isPracticeRef.current) {
          if (practiceCompletedRef.current >= PRACTICE_TRIAL_COUNT) {
            isPracticeRef.current = false;
          }
        }
        startNextTrial();
      }, delayBeforeNextMs);
    },
    [startNextTrial]
  );

  const handleResponseAction = useCallback(() => {
    const currentPhase = phaseRef.current;
    if (currentPhase !== 'waiting' && currentPhase !== 'stimulus') {
      return;
    }
    if (trialHandledRef.current) {
      // Ignore additional clicks or multiple responses for a single trial
      return;
    }
    trialHandledRef.current = true;
    const responsePerfNow = performance.now();
    clearAllTimers();

    const practicing = isPracticeRef.current;

    if (currentPhase === 'waiting') {
      // Premature response before stimulus onset -> False Start
      if (practicing) {
        // Practice false start: warn participant and repeat practice trial without counting in test stats
        setLastTrialWasPractice(true);
        phaseRef.current = 'false_start';
        setPhase('false_start');
        scheduleNextAfterPause(1300);
        return;
      }

      const nextTestNumber = testIndexRef.current + 1;
      const record: TrialRecord = {
        trialNumber: nextTestNumber,
        isPractice: false,
        delayMs: currentDelayMsRef.current,
        stimulusTriggerTimeMs: null,
        responseTimeMs: responsePerfNow,
        reactionTimeMs: null,
        outcome: 'false_start',
        timestampIso: new Date().toISOString(),
      };

      trialsAccumulatorRef.current.push(record);
      setRecordedTrials([...trialsAccumulatorRef.current]);
      setFalseStartCount((c) => c + 1);
      testIndexRef.current = nextTestNumber;
      setTestIndex(nextTestNumber);
      setLastTrialWasPractice(false);

      phaseRef.current = 'false_start';
      setPhase('false_start');
      scheduleNextAfterPause(1300);
      return;
    }

    // Valid response after stimulus presentation
    const triggerTime = stimulusTriggerTimeRef.current ?? responsePerfNow;
    const measuredRt = Math.max(0, responsePerfNow - triggerTime);

    if (practicing) {
      const nextPractice = practiceCompletedRef.current + 1;
      const record: TrialRecord = {
        trialNumber: nextPractice,
        isPractice: true,
        delayMs: currentDelayMsRef.current,
        stimulusTriggerTimeMs: triggerTime,
        responseTimeMs: responsePerfNow,
        reactionTimeMs: measuredRt,
        outcome: 'valid',
        timestampIso: new Date().toISOString(),
      };
      trialsAccumulatorRef.current.push(record);
      setRecordedTrials([...trialsAccumulatorRef.current]);
      practiceCompletedRef.current = nextPractice;
      setPracticeCompleted(nextPractice);
      setLastRtMs(measuredRt);
      setLastTrialWasPractice(true);

      phaseRef.current = 'trial_result';
      setPhase('trial_result');
      scheduleNextAfterPause(1000);
      return;
    }

    const nextTestNumber = testIndexRef.current + 1;
    const record: TrialRecord = {
      trialNumber: nextTestNumber,
      isPractice: false,
      delayMs: currentDelayMsRef.current,
      stimulusTriggerTimeMs: triggerTime,
      responseTimeMs: responsePerfNow,
      reactionTimeMs: measuredRt,
      outcome: 'valid',
      timestampIso: new Date().toISOString(),
    };

    trialsAccumulatorRef.current.push(record);
    setRecordedTrials([...trialsAccumulatorRef.current]);
    setValidCount((c) => c + 1);
    testIndexRef.current = nextTestNumber;
    setTestIndex(nextTestNumber);
    setLastRtMs(measuredRt);
    setLastTrialWasPractice(false);

    phaseRef.current = 'trial_result';
    setPhase('trial_result');
    scheduleNextAfterPause(950);
  }, [clearAllTimers, scheduleNextAfterPause]);

  // Keyboard SPACE response support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (phaseRef.current === 'waiting' || phaseRef.current === 'stimulus') {
          e.preventDefault();
          if (e.repeat) return;
          handleResponseAction();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResponseAction]);

  const handleInitializeAudio = async () => {
    setAudioError(null);
    try {
      const diag = await labAudioEngine.initializeAndUnlock();
      setAudioDiag(diag);
      if (!diag.supported || diag.state !== 'running') {
        setAudioError(
          'Browser blocked or could not initialize Web Audio. Please unmute your tab and click Initialize Audio again.'
        );
        return;
      }
      setAudioTested(true);
    } catch {
      setAudioError('Audio initialization failed. Ensure browser audio permissions are enabled.');
    }
  };

  const handleStartExperiment = async () => {
    if (!activeParticipant) return;
    if (phaseRef.current !== 'setup' && phaseRef.current !== 'completed') return;

    if (!isVisual) {
      const ok = await labAudioEngine.ensureRunning();
      setAudioDiag(labAudioEngine.getDiagnostics());
      if (!ok || !audioTested) {
        setAudioError('Please initialize and test the audio tone before starting the experiment.');
        return;
      }
    }

    clearAllTimers();
    sessionIdRef.current = generateSessionId(mode);
    sessionStartedAtRef.current = new Date().toISOString();
    sessionSavedRef.current = false;

    isPracticeRef.current = true;
    practiceCompletedRef.current = 0;
    testIndexRef.current = 0;
    trialsAccumulatorRef.current = [];

    setPracticeCompleted(0);
    setTestIndex(0);
    setValidCount(0);
    setFalseStartCount(0);
    setLastRtMs(null);
    setRecordedTrials([]);
    setCompletedSession(null);
    setAbortConfirmOpen(false);

    startNextTrial();
  };

  const handlePauseExperiment = () => {
    if (
      phaseRef.current === 'waiting' ||
      phaseRef.current === 'stimulus' ||
      phaseRef.current === 'trial_result' ||
      phaseRef.current === 'false_start'
    ) {
      clearAllTimers();
      phaseRef.current = 'paused';
      setPhase('paused');
    }
  };

  const handleResumeExperiment = async () => {
    if (phaseRef.current !== 'paused') return;
    if (!isVisual) {
      const ok = await labAudioEngine.ensureRunning();
      if (!ok) {
        setAudioError('Unable to resume AudioContext. Please check audio settings.');
        return;
      }
    }
    if (isPracticeRef.current && practiceCompletedRef.current >= PRACTICE_TRIAL_COUNT) {
      isPracticeRef.current = false;
    }
    startNextTrial();
  };

  const handleAbortExperiment = () => {
    clearAllTimers();
    phaseRef.current = 'setup';
    setPhase('setup');
    setAbortConfirmOpen(false);
    trialsAccumulatorRef.current = [];
    sessionSavedRef.current = false;
  };

  const isRunning = phase !== 'setup' && phase !== 'completed';
  const currentPhaseLabel = (() => {
    switch (phase) {
      case 'setup':
        return 'Ready for Calibration';
      case 'waiting':
        return isPracticeRef.current
          ? `Practice Trial ${practiceCompleted + 1} of ${PRACTICE_TRIAL_COUNT} · Waiting`
          : `Test Trial ${testIndex + 1} of ${plannedTrials} · Waiting`;
      case 'stimulus':
        return isPracticeRef.current
          ? `Practice Trial ${practiceCompleted + 1} of ${PRACTICE_TRIAL_COUNT} · Stimulus Active`
          : `Test Trial ${testIndex + 1} of ${plannedTrials} · Stimulus Active`;
      case 'trial_result':
        return lastTrialWasPractice ? 'Practice Trial Completed' : 'Response Recorded';
      case 'false_start':
        return 'False Start Detected';
      case 'paused':
        return 'Session Paused';
      case 'completed':
        return 'Session Completed';
    }
  })();

  const trialProgressDisplay = isPracticeRef.current
    ? `Practice ${Math.min(practiceCompleted + (phase === 'waiting' || phase === 'stimulus' ? 1 : 0), PRACTICE_TRIAL_COUNT)} / ${PRACTICE_TRIAL_COUNT}`
    : `Test ${Math.min(testIndex + (phase === 'waiting' || phase === 'stimulus' ? 1 : 0), plannedTrials)} / ${plannedTrials}`;

  const completedStats = completedSession ? calculateSessionStatistics(completedSession) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
            Experimental Apparatus · {isVisual ? 'Visual Modality' : 'Auditory Modality'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
            {isVisual ? 'Visual Reaction Time Experiment' : 'Auditory Reaction Time Experiment'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isVisual
              ? 'Simple visual reaction time measured from green circular stimulus onset to motor response via mouse/touch or SPACE key.'
              : 'Simple auditory reaction time measured from a 1000 Hz Web Audio tone trigger to motor response via mouse/touch or SPACE key.'}
          </p>
        </div>

        {/* Modality Switcher */}
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => onNavigate('visual-experiment')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isVisual
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:text-navy-900 disabled:opacity-40'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Visual
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => onNavigate('auditory-experiment')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              !isVisual
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:text-navy-900 disabled:opacity-40'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Auditory
          </button>
        </div>
      </div>

      {/* Participant Selection Guard */}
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
                  All recorded trials are linked to the selected Participant ID.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {participants.length > 0 ? (
                <select
                  aria-label="Select active participant"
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
                  className="rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
                >
                  Register First Participant
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('participants')}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Manage Participants
              </button>
            </div>
          </div>

          {!activeParticipant && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Select or register a Participant ID before starting the experiment so session
                records can be stored accurately.
              </span>
            </div>
          )}
        </section>
      )}

      {/* Live Experiment Telemetry Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Status</p>
          <p className="mt-1 truncate text-xs font-semibold text-navy-900">{currentPhaseLabel}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Trial Counter</p>
          <p className="mt-1 font-mono text-sm font-semibold text-navy-900 tabular-nums">
            {trialProgressDisplay}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Last Response</p>
          <p className="mt-1 font-mono text-sm font-semibold text-violet-800 tabular-nums">
            {lastRtMs !== null ? `${lastRtMs.toFixed(2)} ms` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">Valid Responses</p>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-700 tabular-nums">
            {validCount} / {plannedTrials}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500 uppercase">False Starts</p>
          <p className="mt-1 font-mono text-sm font-semibold text-rose-700 tabular-nums">
            {falseStartCount}
          </p>
        </div>
      </section>

      {/* Setup Panel OR Active Experiment Stage OR Completion Screen */}
      {phase === 'setup' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-navy-900">
                2. Experimental Instructions &amp; Procedure
              </h2>
              <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal list-inside">
                <li>
                  Sit comfortably in a quiet environment and keep your index finger poised over the{' '}
                  <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-navy-900">
                    SPACE
                  </kbd>{' '}
                  bar or mouse/touch response pad.
                </li>
                <li>
                  The session begins with <strong>2 mandatory practice trials</strong> (excluded from
                  final test statistics), followed by your chosen number of test trials.
                </li>
                <li>
                  Each trial waits for a fresh random foreperiod between{' '}
                  <span className="font-mono font-medium">1500 ms</span> and{' '}
                  <span className="font-mono font-medium">4000 ms</span>.
                </li>
                <li>
                  {isVisual
                    ? 'Respond as quickly as possible only after the green circular stimulus appears on the dark stage.'
                    : 'Respond as quickly as possible only after you hear the short 1000 Hz audible tone.'}
                </li>
                <li>
                  Responding before stimulus onset logs a <strong>False Start</strong> and is excluded
                  from valid reaction-time calculations.
                </li>
              </ol>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Select Number of Test Trials (plus 2 Practice Trials)
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TRIAL_OPTIONS.map((count) => (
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

            {!isVisual && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-navy-900">
                      Audio Hardware Calibration (Required)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Check device volume and speakers/headphones, then initialize browser audio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInitializeAudio}
                    className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-800 whitespace-nowrap"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{audioTested ? 'Replay Test Tone' : 'Initialize & Test Audio'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono">
                  <span>
                    AudioContext:{' '}
                    <strong className={audioDiag.state === 'running' ? 'text-emerald-700' : 'text-amber-700'}>
                      {audioDiag.state}
                    </strong>
                  </span>
                  {audioDiag.sampleRate && <span>Sample Rate: {audioDiag.sampleRate} Hz</span>}
                  {audioDiag.outputLatencyMs !== null && (
                    <span>Reported Output Latency: {audioDiag.outputLatencyMs.toFixed(1)} ms</span>
                  )}
                </div>

                {audioTested && audioDiag.state === 'running' && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Audio unlocked and test tone played. Ready to start experiment.</span>
                  </p>
                )}

                {audioError && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-rose-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{audioError}</span>
                  </p>
                )}

                <p className="text-[11px] leading-relaxed text-slate-500">
                  Methodological note: Web Audio hardware output latency (sound card buffering,
                  OS mixer, Bluetooth speakers/headphones) adds delay beyond the software tone
                  trigger timestamp.
                </p>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                disabled={!activeParticipant || (!isVisual && (!audioTested || audioDiag.state !== 'running'))}
                onClick={handleStartExperiment}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                <Play className="h-4 w-4" />
                <span>START EXPERIMENT</span>
              </button>
            </div>
          </div>

          {/* Preview Stage */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-slate-900 p-6 text-white flex flex-col items-center justify-center min-h-[320px] text-center">
            {isVisual ? (
              <>
                <div className="h-24 w-24 rounded-full bg-emerald-500/20 border-2 border-dashed border-emerald-400/60 flex items-center justify-center">
                  <div className="h-14 w-14 rounded-full bg-emerald-500" />
                </div>
                <p className="mt-5 font-display text-sm font-semibold text-white">
                  Visual Stimulus Preview
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-300">
                  A high-contrast green circular stimulus will appear on this dark field after a
                  random delay of 1500–4000 ms.
                </p>
              </>
            ) : (
              <>
                <div className="h-20 w-20 rounded-full bg-violet-500/20 border border-violet-400/50 flex items-center justify-center">
                  <Volume2 className="h-9 w-9 text-violet-300" />
                </div>
                <p className="mt-5 font-display text-sm font-semibold text-white">
                  Auditory Stimulus Stage
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-300">
                  During trials, the visual field remains neutral so you respond strictly to the
                  1000 Hz audio tone.
                </p>
              </>
            )}
          </div>
        </section>
      )}

      {/* Active Apparatus Stage */}
      {isRunning && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Top Apparatus Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono font-semibold text-navy-900">
                {isPracticeRef.current ? 'PRACTICE PHASE (Excluded from Stats)' : 'RECORDING TEST TRIALS'}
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
                  onClick={handleResumeExperiment}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Play className="h-3.5 w-3.5" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePauseExperiment}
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
                    onClick={handleAbortExperiment}
                    className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    Confirm Abort
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbortConfirmOpen(false)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Stimulus & Response Pad */}
          <div
            onPointerDown={() => {
              if (phase === 'waiting' || phase === 'stimulus') {
                handleResponseAction();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Reaction time response area"
            className={`relative flex min-h-[380px] sm:min-h-[420px] select-none flex-col items-center justify-center p-6 text-center transition-colors ${
              phase === 'false_start'
                ? 'bg-rose-950 text-white'
                : phase === 'paused'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-950 text-white cursor-pointer'
            }`}
          >
            {phase === 'waiting' && (
              <div className="space-y-4 pointer-events-none">
                <div className="mx-auto h-6 w-6 rounded-full border-2 border-slate-500 flex items-center justify-center">
                  <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                </div>
                <p className="font-display text-xl font-semibold text-slate-100">
                  Wait for {isVisual ? 'the Green Circle' : 'the Audible Tone'}...
                </p>
                <p className="text-xs text-slate-400">
                  Do not click or press SPACE prematurely.
                </p>
              </div>
            )}

            {phase === 'stimulus' && isVisual && (
              <div className="space-y-5 pointer-events-none">
                <div
                  aria-label="Visual green circular stimulus"
                  className="mx-auto h-36 w-36 sm:h-44 sm:w-44 rounded-full bg-emerald-500 shadow-[0_0_50px_rgba(16,185,129,0.45)]"
                />
                <p className="font-display text-lg font-bold tracking-wide text-emerald-300">
                  RESPOND NOW — CLICK OR PRESS SPACE
                </p>
              </div>
            )}

            {phase === 'stimulus' && !isVisual && (
              <div className="space-y-4 pointer-events-none">
                <div className="mx-auto h-6 w-6 rounded-full border-2 border-slate-500 flex items-center justify-center">
                  <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                </div>
                <p className="font-display text-xl font-semibold text-slate-100">
                  Wait for the Audible Tone...
                </p>
                <p className="text-xs text-slate-400">
                  Click anywhere in this pad or press SPACE immediately when you hear the tone.
                </p>
              </div>
            )}

            {phase === 'trial_result' && (
              <div className="space-y-2 pointer-events-none">
                <p className="text-xs font-medium tracking-wider text-violet-300 uppercase">
                  {lastTrialWasPractice
                    ? 'Practice Observation (Excluded from Test Stats)'
                    : 'Valid Test Observation'}
                </p>
                <p className="font-mono text-4xl sm:text-5xl font-bold text-white tabular-nums">
                  {lastRtMs !== null ? `${lastRtMs.toFixed(2)} ms` : '—'}
                </p>
                <p className="text-xs text-slate-300">Preparing next trial...</p>
              </div>
            )}

            {phase === 'false_start' && (
              <div className="space-y-2 pointer-events-none">
                <AlertTriangle className="mx-auto h-10 w-10 text-rose-300" />
                <p className="font-display text-xl font-bold text-white">
                  Premature Response — False Start
                </p>
                <p className="max-w-md text-xs sm:text-sm text-rose-200">
                  {lastTrialWasPractice
                    ? 'You responded before stimulus onset during practice. This practice trial will repeat.'
                    : 'You responded before stimulus onset. Logged as a false start and excluded from reaction-time averages.'}
                </p>
              </div>
            )}

            {phase === 'paused' && (
              <div className="space-y-4">
                <p className="font-display text-xl font-bold text-white">Experiment Paused</p>
                <p className="text-xs text-slate-300">
                  Click Resume above to continue with a fresh random waiting interval.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-600">
            <span>
              Input controls: Click/Tap response pad or press{' '}
              <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                SPACE
              </kbd>
            </span>
            <span className="font-mono tabular-nums">
              Recorded Trials: {recordedTrials.filter((t) => !t.isPractice).length} / {plannedTrials}
            </span>
          </div>
        </section>
      )}

      {/* Completion Screen */}
      {phase === 'completed' && completedSession && completedStats && (
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                  Session Saved Locally · {completedSession.sessionId}
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-navy-900">
                  {isVisual ? 'Visual' : 'Auditory'} Reaction Time Session Complete
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Participant: <strong className="font-mono">{completedSession.participantId}</strong>
                  {completedSession.participantLabel ? ` (${completedSession.participantLabel})` : ''} ·{' '}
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
                  Download CSV
                </button>
                <button
                  type="button"
                  onClick={() => exportSingleSessionJson(completedSession)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Download JSON
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('comparison')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Compare Modalities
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

            {!completedStats.hasValidData ? (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                No valid test observations were recorded in this session ({completedSession.falseStarts}{' '}
                false start{completedSession.falseStarts === 1 ? '' : 's'}). Descriptive reaction-time
                statistics cannot be computed without at least one valid observation.
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  { label: 'Mean RT', val: formatMs(completedStats.meanMs, true) },
                  { label: 'Median RT', val: formatMs(completedStats.medianMs, true) },
                  { label: 'Minimum', val: formatMs(completedStats.minMs, true) },
                  { label: 'Maximum', val: formatMs(completedStats.maxMs, true) },
                  { label: 'Range', val: formatMs(completedStats.rangeMs, true) },
                  { label: 'Std. Dev (SD)', val: formatMs(completedStats.stdDevMs, true) },
                  { label: 'Accuracy', val: formatPct(completedStats.accuracyPct) },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-navy-900 tabular-nums">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Trial-by-Trial Log */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-navy-900 mb-2">
                Trial-by-Trial Observations (Test Trials Included in Statistics)
              </h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Trial #</th>
                      <th className="px-3 py-2.5 font-semibold">Phase</th>
                      <th className="px-3 py-2.5 font-semibold">Foreperiod (ms)</th>
                      <th className="px-3 py-2.5 font-semibold">Reaction Time (ms)</th>
                      <th className="px-3 py-2.5 font-semibold">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {completedSession.trials.map((t, idx) => (
                      <tr
                        key={`${t.isPractice ? 'p' : 't'}-${t.trialNumber}-${idx}`}
                        className={t.isPractice ? 'bg-slate-50/70 text-slate-500' : 'bg-white'}
                      >
                        <td className="px-3 py-2 font-mono tabular-nums">
                          {t.isPractice ? `P${t.trialNumber}` : t.trialNumber}
                        </td>
                        <td className="px-3 py-2">
                          {t.isPractice ? 'Practice (Excluded)' : 'Test Trial'}
                        </td>
                        <td className="px-3 py-2 font-mono tabular-nums">{t.delayMs.toFixed(0)}</td>
                        <td className="px-3 py-2 font-mono font-semibold tabular-nums text-navy-900">
                          {t.reactionTimeMs !== null ? t.reactionTimeMs.toFixed(2) : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {t.outcome === 'valid' ? (
                            <span className="font-medium text-emerald-700">Valid</span>
                          ) : (
                            <span className="font-medium text-rose-700">False Start</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
