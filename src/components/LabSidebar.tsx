import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Target,
  ClipboardList,
  Users,
  Eye,
  Volume2,
  BarChart3,
  GitCompare,
  History,
  FileSpreadsheet,
  Info,
  X,
  Brain,
  Settings,
} from 'lucide-react';
import { NavModuleId, Participant } from '../types/lab';

interface NavItem {
  id: NavModuleId;
  label: string;
  group: 'Foundation' | 'Apparatus' | 'Analysis' | 'Records';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Foundation', icon: LayoutDashboard },
  { id: 'theory', label: 'Introduction & Theory', group: 'Foundation', icon: BookOpen },
  { id: 'objectives', label: 'Objectives', group: 'Foundation', icon: Target },
  { id: 'instructions', label: 'Experimental Instructions', group: 'Foundation', icon: ClipboardList },
  { id: 'participants', label: 'Participant Management', group: 'Apparatus', icon: Users },
  { id: 'visual-experiment', label: 'Visual Reaction Time', group: 'Apparatus', icon: Eye },
  { id: 'auditory-experiment', label: 'Auditory Reaction Time', group: 'Apparatus', icon: Volume2 },
  { id: 'stroop-experiment', label: 'Stroop Effect Test', group: 'Apparatus', icon: Brain },
  { id: 'statistics', label: 'Results & Statistics', group: 'Analysis', icon: BarChart3 },
  { id: 'comparison', label: 'Visual-Auditory Comparison', group: 'Analysis', icon: GitCompare },
  { id: 'history', label: 'Experiment History', group: 'Records', icon: History },
  { id: 'reports', label: 'Reports & Downloads', group: 'Records', icon: FileSpreadsheet },
  { id: 'settings', label: 'Sync & Settings', group: 'Records', icon: Settings },
  { id: 'about', label: 'About the Laboratory', group: 'Records', icon: Info },
];

interface LabSidebarProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  activeParticipant: Participant | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const LabSidebar: React.FC<LabSidebarProps> = ({
  activeModule,
  onSelectModule,
  activeParticipant,
  mobileOpen,
  onCloseMobile,
}) => {
  const groups: Array<NavItem['group']> = ['Foundation', 'Apparatus', 'Analysis', 'Records'];

  const handleNavClick = (id: NavModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Laboratory Navigation"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-navy-900 px-5 py-5 text-white">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wider text-violet-200 uppercase">
              B.N. Mandal University
            </p>
            <h2 className="mt-1 font-display text-sm font-bold leading-snug text-white">
              Virtual Psychology Laboratory
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Dept. of Psychology · Madhepura
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
              Active Participant
            </span>
            <button
              type="button"
              onClick={() => handleNavClick('participants')}
              className="text-xs font-medium text-violet-700 hover:text-violet-900 hover:underline whitespace-nowrap shrink-0"
            >
              {activeParticipant ? 'Switch' : 'Register'}
            </button>
          </div>
          {activeParticipant ? (
            <div className="mt-1">
              <p className="truncate font-mono text-xs font-semibold text-navy-900">
                {activeParticipant.id}
              </p>
              <p className="truncate text-xs text-slate-600">
                {activeParticipant.label || 'Anonymous participant'}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              No participant selected yet
            </p>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((groupName) => {
            const items = NAV_ITEMS.filter((item) => item.group === groupName);
            return (
              <div key={groupName}>
                <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  {groupName}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModule === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-navy-900 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-navy-900'
                          }`}
                          aria-current={isActive ? 'page' : undefined}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-violet-300' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
          Local Storage Mode · Educational Use Only
        </div>
      </aside>
    </>
  );
};
