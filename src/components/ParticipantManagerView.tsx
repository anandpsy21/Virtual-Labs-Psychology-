import React, { useState } from 'react';
import { UserPlus, Edit3, Trash2, Check, History, ShieldCheck } from 'lucide-react';
import { ExperimentSession, GenderOption, NavModuleId, Participant } from '../types/lab';
import { calculateSessionStatistics, formatMs } from '../utils/statistics';

interface ParticipantManagerViewProps {
  participants: Participant[];
  sessions: ExperimentSession[];
  activeParticipantId: string | null;
  onAddParticipant: (participant: Participant) => void;
  onUpdateParticipant: (originalId: string, updated: Participant) => void;
  onDeleteParticipant: (id: string) => void;
  onSelectParticipant: (id: string) => void;
  onViewReport: (sessionId: string) => void;
  onNavigate: (module: NavModuleId) => void;
}

const GENDER_OPTIONS: GenderOption[] = [
  'Prefer not to say',
  'Female',
  'Male',
  'Non-binary',
  '',
];

export const ParticipantManagerView: React.FC<ParticipantManagerViewProps> = ({
  participants,
  sessions,
  activeParticipantId,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
  onSelectParticipant,
  onViewReport,
  onNavigate,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);
  const [participantId, setParticipantId] = useState<string>('');
  const [label, setLabel] = useState<string>('');
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<GenderOption>('Prefer not to say');
  const [experimentDate, setExperimentDate] = useState<string>(todayStr);
  const [remarks, setRemarks] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [historyParticipantId, setHistoryParticipantId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingOriginalId(null);
    setParticipantId('');
    setLabel('');
    setAge('');
    setGender('Prefer not to say');
    setExperimentDate(todayStr);
    setRemarks('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormNotice(null);

    const trimmedId = participantId.trim();
    if (!trimmedId) {
      setFormError('Participant ID is required.');
      return;
    }

    if (age.trim() !== '') {
      const numericAge = Number(age);
      if (Number.isNaN(numericAge) || numericAge < 5 || numericAge > 120) {
        setFormError('If provided, age must be between 5 and 120.');
        return;
      }
    }

    const duplicateExists = participants.some(
      (p) => p.id.toLowerCase() === trimmedId.toLowerCase() && p.id !== editingOriginalId
    );
    if (duplicateExists) {
      setFormError(`Participant ID "${trimmedId}" already exists. Use a unique ID.`);
      return;
    }

    const nowIso = new Date().toISOString();

    if (editingOriginalId) {
      const existing = participants.find((p) => p.id === editingOriginalId);
      const updated: Participant = {
        id: trimmedId,
        label: label.trim(),
        age: age.trim(),
        gender,
        experimentDate: experimentDate || todayStr,
        remarks: remarks.trim(),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };
      onUpdateParticipant(editingOriginalId, updated);
      setFormNotice(`Updated participant ${updated.id}.`);
      resetForm();
    } else {
      const created: Participant = {
        id: trimmedId,
        label: label.trim(),
        age: age.trim(),
        gender,
        experimentDate: experimentDate || todayStr,
        remarks: remarks.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      onAddParticipant(created);
      onSelectParticipant(created.id);
      setFormNotice(`Registered and selected participant ${created.id}.`);
      resetForm();
    }
  };

  const handleStartEdit = (p: Participant) => {
    setEditingOriginalId(p.id);
    setParticipantId(p.id);
    setLabel(p.label);
    setAge(p.age);
    setGender(p.gender);
    setExperimentDate(p.experimentDate);
    setRemarks(p.remarks);
    setFormError(null);
    setFormNotice(null);
  };

  const inspectedSessions = historyParticipantId
    ? sessions.filter((s) => s.participantId === historyParticipantId)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Participant Registry
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Participant Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Register participant IDs to link visual and auditory sessions. Sensitive personal data is
          not requested.
        </p>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600">
        <ShieldCheck className="h-4 w-4 shrink-0 text-navy-800 mt-0.5" />
        <span>
          Privacy protection: Participant records and experiment observations are stored exclusively
          in your local browser (<code className="font-mono">localStorage</code>) and are never
          uploaded or published externally.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Registration / Edit Form */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-navy-900">
            {editingOriginalId ? `Edit Participant (${editingOriginalId})` : 'Register Participant'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="p-id" className="block text-xs font-semibold text-slate-700">
                Participant ID <span className="text-rose-600">*</span>
              </label>
              <input
                id="p-id"
                type="text"
                required
                placeholder="e.g., BNMU-PSY-01"
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="p-label" className="block text-xs font-semibold text-slate-700">
                Participant Name or Anonymous Label (Optional)
              </label>
              <input
                id="p-label"
                type="text"
                placeholder="e.g., Student A or Anonymous"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="p-age" className="block text-xs font-semibold text-slate-700">
                  Age (Optional)
                </label>
                <input
                  id="p-age"
                  type="number"
                  min={5}
                  max={120}
                  placeholder="Years"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="p-gender" className="block text-xs font-semibold text-slate-700">
                  Gender (Optional)
                </label>
                <select
                  id="p-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt || 'unspecified'} value={opt}>
                      {opt || 'Not specified'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="p-date" className="block text-xs font-semibold text-slate-700">
                Date of Experiment
              </label>
              <input
                id="p-date"
                type="date"
                value={experimentDate}
                onChange={(e) => setExperimentDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="p-remarks" className="block text-xs font-semibold text-slate-700">
                Remarks (Optional)
              </label>
              <textarea
                id="p-remarks"
                rows={2}
                placeholder="e.g., Right-handed, rested, wearing corrective lenses"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {formError}
              </p>
            )}
            {formNotice && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {formNotice}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{editingOriginalId ? 'Save Changes' : 'Add Participant'}</span>
              </button>
              {editingOriginalId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Registered Participants List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-900">
                Registered Participants ({participants.length})
              </h2>
              {activeParticipantId && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('visual-experiment')}
                    className="rounded-md bg-violet-700 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-800"
                  >
                    Start Experiment
                  </button>
                </div>
              )}
            </div>

            {participants.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No participants registered yet. Add a Participant ID on the left to begin.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {participants.map((p) => {
                  const isActive = p.id === activeParticipantId;
                  const pSessions = sessions.filter((s) => s.participantId === p.id);
                  const isConfirmingDelete = confirmDeleteId === p.id;

                  return (
                    <div
                      key={p.id}
                      className={`p-4 sm:p-5 transition-colors ${
                        isActive ? 'bg-violet-50/50' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-navy-900">
                              {p.id}
                            </span>
                            {p.label && (
                              <span className="text-sm text-slate-700">· {p.label}</span>
                            )}
                            {isActive && (
                              <span className="text-xs font-semibold text-violet-700">
                                · Active Participant
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            Date: {p.experimentDate}
                            {p.age ? ` · Age: ${p.age}` : ''}
                            {p.gender ? ` · ${p.gender}` : ''}
                            {` · ${pSessions.length} session${pSessions.length === 1 ? '' : 's'}`}
                          </p>
                          {p.remarks && (
                            <p className="mt-1 text-xs text-slate-600">Remarks: {p.remarks}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectParticipant(p.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-navy-900 text-white'
                                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{isActive ? 'Selected' : 'Select'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setHistoryParticipantId(historyParticipantId === p.id ? null : p.id)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <History className="h-3.5 w-3.5" />
                            <span>History</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartEdit(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            aria-label={`Edit ${p.id}`}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          {!isConfirmingDelete ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                              aria-label={`Delete ${p.id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteParticipant(p.id);
                                  setConfirmDeleteId(null);
                                  if (historyParticipantId === p.id) {
                                    setHistoryParticipantId(null);
                                  }
                                }}
                                className="rounded-lg bg-rose-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Participant Session History Panel */}
          {historyParticipantId && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-navy-900">
                  Experiment History for <span className="font-mono">{historyParticipantId}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryParticipantId(null)}
                  className="text-xs text-slate-500 hover:text-navy-900"
                >
                  Close
                </button>
              </div>
              {inspectedSessions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No completed sessions recorded for this participant yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Session ID</th>
                        <th className="px-3 py-2 font-semibold">Modality</th>
                        <th className="px-3 py-2 font-semibold">Date</th>
                        <th className="px-3 py-2 font-semibold">Mean RT</th>
                        <th className="px-3 py-2 font-semibold text-right">Report</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {inspectedSessions.map((s) => {
                        const st = calculateSessionStatistics(s);
                        return (
                          <tr key={s.sessionId}>
                            <td className="px-3 py-2 font-mono">{s.sessionId}</td>
                            <td className="px-3 py-2 capitalize">{s.experimentType}</td>
                            <td className="px-3 py-2">
                              {new Date(s.completedAt).toLocaleDateString()}
                            </td>
                            <td className="px-3 py-2 font-mono tabular-nums">
                              {formatMs(st.meanMs, true)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => onViewReport(s.sessionId)}
                                className="font-semibold text-violet-700 hover:underline"
                              >
                                View Report
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
