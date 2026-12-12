import React from 'react';
import { NavModuleId } from '../types/lab';
import { ArrowRight, Eye, Volume2 } from 'lucide-react';

interface ModuleNavProps {
  onNavigate: (module: NavModuleId) => void;
}

export const TheoryModule: React.FC<ModuleNavProps> = ({ onNavigate }) => {
  const concepts = [
    {
      title: '1. Definition of Reaction Time',
      body: 'Reaction time (RT) is the elapsed time interval between the sudden presentation of a sensory stimulus and the initiation of an observable voluntary motor response by a human participant. It serves as an index of central nervous system processing speed, encompassing sensory transduction, neural conduction, central decision-making, and motor execution.',
    },
    {
      title: '2. Stimulus and Response',
      body: 'A stimulus is a controlled physical event—such as a visual light flash or an audible tone—presented to a sensory receptor. A response is the intentional motor action performed by the participant upon detecting that stimulus, such as pressing the SPACE key or clicking a response button.',
    },
    {
      title: '3. Stimulus-Response Interval',
      body: 'The stimulus-response interval denotes the exact temporal duration spanning from the instant the stimulus becomes physically detectable to the instant the response switch or key registers activation. In experimental psychology, a randomized preparatory waiting period (foreperiod) precedes stimulus onset to prevent rhythmic anticipation.',
    },
    {
      title: '4. Visual Reaction Time',
      body: 'Visual reaction time measures response latency to an optical stimulus detected by photoreceptors in the retina, transmitted via the optic nerve to the visual cortex, and relayed to motor areas. Visual perception involves photochemical transduction in rods and cones prior to cortical integration.',
    },
    {
      title: '5. Auditory Reaction Time',
      body: 'Auditory reaction time measures response latency to an acoustic stimulus detected by mechanoreceptors (hair cells) in the cochlea and transmitted through the auditory brainstem pathways to the primary auditory cortex. Laboratory results depend on both neural processing and sound-delivery hardware.',
    },
    {
      title: '6. Simple Reaction Time',
      body: 'In a simple reaction time paradigm, there is only one predetermined stimulus (e.g., a green circle or a 1000 Hz tone) and one fixed motor response. Because no stimulus discrimination or response selection between alternatives is required, simple RT isolates basic sensory-motor speed.',
    },
    {
      title: '7. Factors Affecting Reaction Time',
      body: 'Measured reaction time varies with stimulus intensity and duration, modality, foreperiod predictability, age, practice effects, caffeine or medication state, ambient distractions, and hardware input/output characteristics.',
    },
    {
      title: '8. Attention and Concentration',
      body: 'Sustained selective attention primes sensory pathways and motor readiness. Lapses in concentration or divided attention prolong the central processing stage and increase trial-to-trial variability (higher standard deviation), while excessive anticipatory tension can cause premature false starts.',
    },
    {
      title: '9. Fatigue and Alertness',
      body: 'Physical or cognitive fatigue, sleep deprivation, and low arousal slow neural transmission and impair vigilance, resulting in longer mean reaction times and wider dispersion across trials. Optimal alertness supports consistent, accurate responding.',
    },
    {
      title: '10. Individual Differences',
      body: 'Healthy individuals naturally exhibit distinct baseline reaction-time profiles shaped by motor habits, sensory acuity, familiarity with input devices, and cognitive pacing. Experimental psychology studies these variations descriptively without treating simple RT alone as a clinical diagnostic score.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Theoretical Background
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Introduction and Theoretical Background
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Foundational principles of mental chronometry and human stimulus-response measurement.
        </p>
      </div>

      {/* Fundamental Equation Box */}
      <section className="rounded-xl border border-slate-200 bg-navy-900 p-6 text-white">
        <p className="text-xs font-semibold tracking-wider text-violet-200 uppercase">
          Fundamental Chronometric Equation
        </p>
        <p className="mt-3 font-mono text-lg sm:text-xl font-semibold text-white">
          Reaction Time = Response Time − Stimulus Presentation Time
        </p>
        <p className="mt-3 max-w-3xl text-xs sm:text-sm leading-relaxed text-slate-200">
          Reaction time is measured in <strong>milliseconds (ms)</strong>, where{' '}
          <span className="font-mono">1000 ms = 1 second</span>. Because human simple reaction times
          typically span fractions of a second, millisecond-scale resolution (via high-resolution
          software timers such as <code className="font-mono">performance.now()</code>) is essential
          for recording meaningful trial differences.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {concepts.map((c) => (
          <article key={c.title} className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-base font-semibold text-navy-900">{c.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.body}</p>
          </article>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('objectives')}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <span>Continue to Objectives</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export const ObjectivesModule: React.FC<ModuleNavProps> = ({ onNavigate }) => {
  const objectives = [
    {
      num: '01',
      title: 'To measure human visual reaction time',
      detail:
        'Present a standardized green circular stimulus after randomized foreperiods (1500–4000 ms) and record response latency in milliseconds.',
    },
    {
      num: '02',
      title: 'To measure human auditory reaction time',
      detail:
        'Synthesize a calibrated 1000 Hz audio tone via the Web Audio API after randomized foreperiods and record response latency separately.',
    },
    {
      num: '03',
      title: 'To calculate mean reaction time',
      detail:
        'Compute the arithmetic average across valid test trials while strictly excluding practice trials and premature false starts.',
    },
    {
      num: '04',
      title: 'To calculate median reaction time',
      detail:
        'Order valid observations ascendingly and identify the central tendency unaffected by occasional extreme slow trials.',
    },
    {
      num: '05',
      title: 'To calculate standard deviation',
      detail:
        'Quantify trial-to-trial consistency using population standard deviation alongside minimum, maximum, range, and response accuracy.',
    },
    {
      num: '06',
      title: 'To compare visual and auditory reaction-time observations',
      detail:
        'Examine empirical differences between visual and auditory sessions within or across participants while accounting for hardware latency.',
    },
    {
      num: '07',
      title: 'To understand individual variations in response speed',
      detail:
        'Observe how attention, alertness, practice, and inter-individual differences appear across multi-participant records.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Academic Purpose
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Experimental Objectives
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          University Department of Psychology · Practical Curriculum Objectives
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
        {objectives.map((obj) => (
          <div key={obj.num} className="flex items-start gap-4 p-5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 font-mono text-xs font-bold text-white">
              {obj.num}
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-navy-900">{obj.title}</h2>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">{obj.detail}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('instructions')}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <span>View Experimental Instructions</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export const InstructionsModule: React.FC<ModuleNavProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Standard Operating Procedure
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Experimental Instructions
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Follow these standardized steps before conducting Visual or Auditory Reaction Time trials.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-navy-900">
            Part A. Preparation &amp; Participant Setup
          </h2>
          <ol className="space-y-2.5 text-sm text-slate-700 list-decimal list-inside">
            <li>Open the <strong>Participant Management</strong> module and register or select a Participant ID.</li>
            <li>Ensure the room is quiet and free from visual or auditory distractions.</li>
            <li>Position your dominant hand comfortably over the mouse, touchscreen, or keyboard <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">SPACE</code> bar.</li>
            <li>Choose your planned test trial count (<span className="font-mono">5, 10, 15, or 20</span> trials).</li>
            <li>Complete the <strong>2 mandatory practice trials</strong> at the start of every session. Practice trials verify comprehension and are automatically excluded from statistical calculations.</li>
          </ol>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-navy-900">
            Part B. Trial Rules &amp; False-Start Control
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-700 list-disc list-inside">
            <li>Each trial waits for an unpredictable random delay between <strong>1500 ms and 4000 ms</strong>.</li>
            <li><strong>Do not anticipate</strong> or press before stimulus onset. Premature inputs are flagged as <strong>False Starts</strong> and excluded from mean/median/SD calculations.</li>
            <li>Only the first response per trial is accepted; repeated clicks or held keys are ignored.</li>
            <li>For the <strong>Auditory Reaction Time</strong> experiment, check device volume and click <em>Initialize &amp; Test Audio</em> before starting so the Web Audio API context is unlocked.</li>
            <li>Use <strong>Pause</strong> or <strong>Abort</strong> safely at any moment if an interruption occurs.</li>
          </ul>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('visual-experiment')}
          className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
        >
          <Eye className="h-4 w-4" />
          <span>Go to Visual Experiment</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('auditory-experiment')}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-800"
        >
          <Volume2 className="h-4 w-4" />
          <span>Go to Auditory Experiment</span>
        </button>
      </div>
    </div>
  );
};

export const AboutLabModule: React.FC = () => {
  const limitations = [
    {
      title: 'Display Refresh Rate',
      text: 'Standard monitors refresh at 60 Hz (~16.67 ms per frame) or 120 Hz (~8.33 ms). A visual stimulus scheduled in software only becomes physically visible on the next screen refresh cycle.',
    },
    {
      title: 'Browser Event Loop & Scheduling',
      text: 'JavaScript timers (setTimeout) and rendering callbacks (requestAnimationFrame) are subject to browser main-thread scheduling, garbage collection, and background tab throttling.',
    },
    {
      title: 'Audio Output Hardware Latency',
      text: 'Web Audio API synthesis relies on OS audio mixers, sound card DAC buffers, and speaker/headphone transmission (especially Bluetooth devices), introducing latency beyond the software trigger timestamp.',
    },
    {
      title: 'Keyboard, Mouse & Touchscreen Polling',
      text: 'Input peripherals sample presses at hardware polling intervals (typically 125 Hz to 1000 Hz, or 1–8 ms+) and touchscreens add digitizer processing latency.',
    },
    {
      title: 'Operating System Delays',
      text: 'Multitasking OS kernels prioritize system interrupts and background services, creating minor timing jitter across runs.',
    },
    {
      title: 'Non-Clinical Educational Scope',
      text: 'This application is designed strictly for psychology education and demonstration. Measurements are not laboratory-grade hardware chronometry and must never be used to diagnose, rank, or clinically classify participants.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Institution &amp; Scientific Scope
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          About the Virtual Psychology Laboratory
        </h1>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900">
          University Department of Psychology
        </h2>
        <p className="text-sm font-medium text-violet-800">
          B.N. Mandal University, Madhepura, Bihar, India
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          This Virtual Psychology Laboratory provides students, instructors, and researchers with an
          accessible browser-based experimental platform for studying human reaction time across visual
          and auditory modalities. All participant metadata and experimental trial records are stored
          locally in the user&apos;s browser (<code className="font-mono text-xs">localStorage</code>)
          without external servers, paid APIs, or public data exposure.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-navy-900">
          Scientific Reliability &amp; Timing Limitations
        </h2>
        <p className="text-sm text-slate-600">
          Software timing uses the browser High Resolution Time API (
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
            performance.now()
          </code>
          ). Actual physical stimulus onset and motor response registration can differ from software
          timestamps due to:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {limitations.map((item) => (
            <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-navy-900">{item.title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-navy-900">
          Demonstration &amp; Local Operation Guide
        </h2>
        <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
          <li>
            <strong>Register Participant:</strong> Open <em>Participant Management</em>, enter a
            Participant ID (e.g., <code className="font-mono text-xs">BNMU-01</code>), and select
            that participant.
          </li>
          <li>
            <strong>Run Visual Session:</strong> Open <em>Visual Reaction Time</em>, choose 10 test
            trials, complete 2 practice trials, and respond to the green circle via click or{' '}
            <code className="font-mono text-xs">SPACE</code>.
          </li>
          <li>
            <strong>Run Auditory Session:</strong> Open <em>Auditory Reaction Time</em>, click{' '}
            <em>Initialize &amp; Test Audio</em> to verify speaker/headphone volume, and complete the
            auditory trials.
          </li>
          <li>
            <strong>Inspect Analysis &amp; Reports:</strong> Review descriptive statistics in{' '}
            <em>Results &amp; Statistics</em>, compare modalities in{' '}
            <em>Visual-Auditory Comparison</em>, and print/save PDF or export CSV in{' '}
            <em>Reports &amp; Downloads</em>.
          </li>
        </ol>
      </section>
    </div>
  );
};
