import React, { useState } from 'react';
import { Cloud, CheckCircle2, AlertTriangle, RefreshCw, Download, RotateCcw, Shield } from 'lucide-react';
import { ExperimentSession, Participant, RemoteSyncSettings } from '../types/lab';
import {
  DEFAULT_SYNC_SETTINGS,
  exportAllSessionsJson,
  isValidHttpUrl,
  pushSessionsToRemoteEndpoint,
} from '../utils/storage';

interface SettingsViewProps {
  settings: RemoteSyncSettings;
  sessions: ExperimentSession[];
  participants: Participant[];
  onSaveSettings: (next: RemoteSyncSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  sessions,
  participants,
  onSaveSettings,
}) => {
  const [draft, setDraft] = useState<RemoteSyncSettings>(settings);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (draft.enabled && !isValidHttpUrl(draft.endpointUrl)) {
      setStatusMessage({
        ok: false,
        text: 'Please provide a valid HTTP or HTTPS endpoint URL when remote sync is enabled.',
      });
      return;
    }

    onSaveSettings(draft);
    setStatusMessage({
      ok: true,
      text: 'Local configuration settings saved in browser storage.',
    });
  };

  const handleSyncNow = async () => {
    setStatusMessage(null);
    if (!isValidHttpUrl(draft.endpointUrl)) {
      setStatusMessage({
        ok: false,
        text: 'Enter a valid HTTP or HTTPS endpoint URL before syncing.',
      });
      return;
    }

    setIsSyncing(true);
    const result = await pushSessionsToRemoteEndpoint(draft, sessions, participants);
    setIsSyncing(false);

    const updated: RemoteSyncSettings = {
      ...draft,
      lastSyncAt: new Date().toISOString(),
      lastSyncStatus: result.statusText,
    };
    setDraft(updated);
    onSaveSettings(updated);
    setStatusMessage({ ok: result.ok, text: result.statusText });
  };

  const handleReset = () => {
    setDraft(DEFAULT_SYNC_SETTINGS);
    onSaveSettings(DEFAULT_SYNC_SETTINGS);
    setStatusMessage({
      ok: true,
      text: 'Configuration reset to Local-Only mode.',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-violet-700 uppercase">
          Optional Data Integration
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900">
          Local Configuration &amp; Remote Sync Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          By default, all data stays locally in your browser. Optionally configure a custom backend
          or cloud storage REST proxy endpoint to synchronize JSON experiment archives.
        </p>
      </div>

      {/* Security Note */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 flex items-start gap-3">
        <Shield className="h-5 w-5 shrink-0 text-navy-900 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-600 space-y-1">
          <p className="font-semibold text-navy-900">Client-Side Security &amp; Proxy Guidance</p>
          <p>
            API keys or cloud storage secrets are never stored in browser settings. If your custom
            backend or cloud bucket requires authentication, route requests through a CORS-enabled
            server-side proxy endpoint (such as <code className="font-mono text-xs">/api/lab-sync</code>)
            that injects credentials securely on the server.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-navy-900">
                Custom Backend / Storage Endpoint
              </h2>
              <p className="text-xs text-slate-500">
                Current mode: {draft.enabled ? 'Remote Sync Enabled' : 'Local Storage Only'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy-900 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-violet-600"
              />
              <span>Enable Remote Sync</span>
            </label>
          </div>

          <div>
            <label htmlFor="sync-endpoint" className="block text-xs font-semibold text-slate-700">
              Custom REST Endpoint URL (HTTP / HTTPS)
            </label>
            <input
              id="sync-endpoint"
              type="url"
              placeholder="https://your-university-server.example.edu/api/psychology-lab/sessions"
              value={draft.endpointUrl}
              onChange={(e) => setDraft({ ...draft, endpointUrl: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs sm:text-sm text-navy-900 focus:border-violet-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sync-method" className="block text-xs font-semibold text-slate-700">
                HTTP Request Method
              </label>
              <select
                id="sync-method"
                value={draft.httpMethod}
                onChange={(e) =>
                  setDraft({ ...draft, httpMethod: e.target.value as 'POST' | 'PUT' })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-navy-900 focus:border-violet-600 focus:outline-none"
              >
                <option value="POST">POST (Append / Ingest)</option>
                <option value="PUT">PUT (Replace Archive)</option>
              </select>
            </div>

            <div className="flex flex-col justify-end space-y-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.autoSyncOnComplete}
                  onChange={(e) =>
                    setDraft({ ...draft, autoSyncOnComplete: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-navy-900"
                />
                <span>Auto-sync upon session completion</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.includeParticipantDemographics}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      includeParticipantDemographics: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-navy-900"
                />
                <span>Include optional demographics in payload</span>
              </label>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-xs ${
                statusMessage.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {statusMessage.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="submit"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Save Configuration
            </button>

            <button
              type="button"
              disabled={isSyncing || !draft.endpointUrl.trim()}
              onClick={handleSyncNow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800 disabled:bg-slate-300 disabled:text-slate-500"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Push Archive Now'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </form>

        {/* Sync Status & Local JSON Backup */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-violet-700" />
            <h2 className="font-display text-base font-semibold text-navy-900">
              Archive Status &amp; Manual JSON Backup
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Local Sessions Ready to Export</p>
              <p className="mt-1 font-mono text-base font-semibold text-navy-900 tabular-nums">
                {sessions.length} session(s) · {participants.length} participant(s)
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-slate-500">Last Remote Sync Attempt</p>
              <p className="mt-1 font-mono text-xs font-medium text-navy-900">
                {settings.lastSyncAt
                  ? new Date(settings.lastSyncAt).toLocaleString()
                  : 'No remote sync attempted'}
              </p>
              {settings.lastSyncStatus && (
                <p className="mt-1 text-slate-600">{settings.lastSyncStatus}</p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2">
            <p className="text-xs text-slate-600">
              Download the complete laboratory dataset in JSON format for manual upload or offline
              statistical software (R, Python, SPSS).
            </p>
            <button
              type="button"
              onClick={() => exportAllSessionsJson(sessions, participants)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Complete JSON Archive</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
