import React from 'react';
import {
  ArrowRight,
  Eye,
  Volume2,
  Users,
  BookOpen,
  BarChart3,
  FileSpreadsheet,
  Target,
  ClipboardList,
  Brain,
  Settings,
} from 'lucide-react';
import { ExperimentSession, NavModuleId, Participant } from '../types/lab';
import { calculateAggregateStatistics, formatMs } from '../utils/statistics';

interface DashboardViewProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  activeParticipant: Participant | null;
  onNavigate: (module: NavModuleId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  participants,
  sessions,
  activeParticipant,
  onNavigate,
}) => {
  const aggregateStats = calculateAggregateStatistics(sessions);
  const visualCount = sessions.filter((s) => s.experimentType === 'visual').length;
  const auditoryCount = sessions.filter((s) => s.experimentType === 'auditory').length;
  const stroopCount = sessions.filter((s) => s.experimentType === 'stroop').length;

  const handleEnterLaboratory = () => {
    if (!activeParticipant) {
      onNavigate('participants');
    } else {
      onNavigate('visual-experiment');
    }
  };

  return (
    <div className="space-y-8">
      {/* Institutional Hero Card */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
                University Department of Psychology · B.N. Mandal University, Madhepura, Bihar, India
              </p>
              <h1 className="mt-3 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-navy-900 text-balance">
                VIRTUAL PSYCHOLOGY LABORATORY
              </h1>
              <p className="mt-1.5 font-display text-lg sm:text-xl font-semibold text-violet-800">
                Measurement of Human Reaction Time
              </p>
              <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600">
                An interactive undergraduate and postgraduate experimental psychology workstation
                designed to measure simple visual and auditory reaction times in milliseconds,
                compute descriptive statistics from empirical observations, and generate printable
                laboratory reports.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleEnterLaboratory}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 whitespace-nowrap shrink-0"
              >
                <span>Enter Laboratory</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('visual-experiment')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Eye className="h-4 w-4 text-violet-700" />
                <span>Visual Reaction Test</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('auditory-experiment')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-4 w-4 text-violet-700" />
                <span>Auditory Reaction Test</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('stroop-experiment')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Brain className="h-4 w-4 text-violet-700" />
                <span>Stroop Effect Test</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/80 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Laboratory Readiness Checklist
              </h2>
              <ol className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-xs font-semibold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-medium text-navy-900">Register or Select Participant</p>
                    <p className="text-xs text-slate-500">
                      {activeParticipant
                        ? `Active: ${activeParticipant.id}${activeParticipant.label ? ` (${activeParticipant.label})` : ''}`
                        : 'Assign an ID before recording trials.'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-violet-700 font-mono text-xs font-semibold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-medium text-navy-900">Complete 2 Practice Trials</p>
                    <p className="text-xs text-slate-500">
                      Practice trials verify stimulus perception and are excluded from statistics.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-700 font-mono text-xs font-semibold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-medium text-navy-900">Analyze &amp; Export Report</p>
                    <p className="text-xs text-slate-500">
                      Inspect mean, median, SD, charts, CSV, and printable PDF reports.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span>Timing API: performance.now()</span>
              <button
                type="button"
                onClick={() => onNavigate('instructions')}
                className="font-medium text-violet-700 hover:underline whitespace-nowrap"
              >
                Read Protocol
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Empirical Recorded Metrics Summary (Strictly from localStorage) */}
      <section aria-labelledby="lab-metrics-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 id="lab-metrics-heading" className="text-base font-semibold text-navy-900">
            Recorded Laboratory Summary
          </h2>
          <p className="text-xs text-slate-500">
            Computed exclusively from locally recorded experimental sessions
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Registered Participants</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-navy-900 tabular-nums">
              {participants.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Stored locally in browser</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Completed Sessions</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-navy-900 tabular-nums">
              {sessions.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {visualCount} Visual · {auditoryCount} Auditory · {stroopCount} Stroop
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Valid Test Observations</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-navy-900 tabular-nums">
              {aggregateStats.validCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {aggregateStats.falseStartCount} false start{aggregateStats.falseStartCount === 1 ? '' : 's'} excluded
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">Aggregate Mean Reaction Time</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-violet-800 tabular-nums">
              {aggregateStats.hasValidData ? formatMs(aggregateStats.meanMs) : '—'}
              {aggregateStats.hasValidData && (
                <span className="ml-1.5 text-xs font-normal text-slate-500">ms</span>
              )}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {aggregateStats.hasValidData
                ? `SD ${formatMs(aggregateStats.stdDevMs)} ms`
                : 'No valid trials recorded yet'}
            </p>
          </div>
        </div>
      </section>

      {/* Core Laboratory Modules Grid */}
      <section aria-labelledby="lab-modules-heading">
        <h2 id="lab-modules-heading" className="text-base font-semibold text-navy-900 mb-3">
          Laboratory Modules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              id: 'theory' as NavModuleId,
              title: 'Introduction & Theory',
              desc: 'Stimulus-response interval, visual vs. auditory pathways, and the RT equation.',
              icon: BookOpen,
            },
            {
              id: 'objectives' as NavModuleId,
              title: 'Experimental Objectives',
              desc: 'Seven academic learning objectives covering measurement, statistics, and variation.',
              icon: Target,
            },
            {
              id: 'instructions' as NavModuleId,
              title: 'Experimental Instructions',
              desc: 'Standardized operating procedure, practice rules, and audio calibration guide.',
              icon: ClipboardList,
            },
            {
              id: 'participants' as NavModuleId,
              title: 'Participant Management',
              desc: 'Register participant IDs, manage optional demographics, and review individual runs.',
              icon: Users,
            },
            {
              id: 'statistics' as NavModuleId,
              title: 'Results & Statistical Analysis',
              desc: 'Mean, median, min, max, range, population SD, accuracy, and empirical charts.',
              icon: BarChart3,
            },
            {
              id: 'reports' as NavModuleId,
              title: 'Reports & Downloads',
              desc: 'Generate formal university lab reports, print to PDF, and export CSV or JSON.',
              icon: FileSpreadsheet,
            },
            {
              id: 'stroop-experiment' as NavModuleId,
              title: 'Stroop Effect Experiment',
              desc: 'Measure cognitive interference across congruent and incongruent color-word trials.',
              icon: Brain,
            },
            {
              id: 'settings' as NavModuleId,
              title: 'Local Config & Remote Sync',
              desc: 'Optionally connect to a custom backend endpoint or download JSON archives.',
              icon: Settings,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-violet-300 hover:bg-slate-50/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 text-navy-900 group-hover:bg-violet-50 group-hover:text-violet-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-700" />
                </div>
                <h3 className="mt-3 font-display text-sm font-semibold text-navy-900">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
