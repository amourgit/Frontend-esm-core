import { useTranslation } from 'react-i18next';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Mail, Send, CheckCircle2, Sparkles, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { type DirectoryEmployee, getEmployeeUuid } from '../data/directory-data';
import { playXboxSound } from '@egen/ui-kit/internal';

export type CollaborateurTabKey = 'parcours' | 'conges' | 'competences' | 'documents';

interface CollaborateurDetailHeaderProps {
  employee: DirectoryEmployee;
  activeTab: CollaborateurTabKey;
  onTabChange: (tab: CollaborateurTabKey) => void;
  onPrevEmployee?: () => void;
  onNextEmployee?: () => void;
}

export const COLLABORATEUR_TABS: Array<{ key: CollaborateurTabKey; label: string; count?: number }> = [
  { key: 'parcours', label: 'rhFicheTabCareer' },
  { key: 'conges', label: 'navLeaves' },
  { key: 'competences', label: 'rhFicheTabSkills' },
  { key: 'documents', label: 'navDocuments' },
];

export function CollaborateurDetailHeader({
  employee,
  activeTab,
  onTabChange,
  onPrevEmployee,
  onNextEmployee,
}: CollaborateurDetailHeaderProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleBackToAnnuaire = () => {
    playXboxSound('back');
    navigate('/rh/personnes');
  };

  const employeeUuid = employee.uuid || getEmployeeUuid(employee);

  return (
    <div className="w-full flex flex-col gap-5 pt-3 pb-2 select-none">
      {/* ── Top Bar: Back Button, Avatar, Name & ID, Action Controls ── */}
      <div className="w-full flex flex-wrap items-center justify-between gap-4">
        {/* Left: Back button + Avatar + Name + Active Status + ID */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          {/* Back button */}
          <button
            type="button"
            onClick={handleBackToAnnuaire}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-muted hover:bg-accent text-muted-foreground hover:text-accent-foreground border border-border transition-all shadow-sm shrink-0"
            title={t('rhFicheBack')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Avatar with Status Ring */}
          <div className="relative shrink-0">
            <img
              src={employee.avatar}
              alt={employee.fullName}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-border shadow-md"
            />
            <span
              className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-card ${
                employee.status !== 'available' ? 'bg-muted-foreground' : 'bg-success-500 ring-2 ring-success-500/50'
              }`}
              title={employee.statusLabel}
            />
          </div>

          {/* Name & Metadata */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight truncate">
                {employee.fullName}
              </h1>
              {employee.badge && (
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-md bg-muted text-foreground border border-border">
                  {employee.badge}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-muted-foreground/80 mt-0.5">
              {/* Active Status Pill */}
              <div className="flex items-center gap-1.5 text-success-500 font-medium">
                <span className="w-2 h-2 rounded-full bg-success-500 animate-pulse" />
                <span>{employee.statusLabel}</span>
              </div>

              <span className="text-muted-foreground">•</span>

              {/* Customer / Collaborator ID */}
              <span className="font-mono text-muted-foreground">
                {t('rhFicheStaffId')} <strong className="text-foreground font-semibold">{employee.extension}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Actions (Options, Send Message, Previous/Next arrows) */}
        <div className="flex items-center gap-2 sm:gap-3 ml-auto">
          {/* Options button */}
          

          {employee.email ? (
            <a
              href={`mailto:${employee.email}`}
              className="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-card shadow-sm hover:bg-accent text-foreground font-medium text-xs sm:text-sm border border-border transition-all"
            >
              <Mail className="w-4 h-4 text-foreground" />
              <span>{t('rhFicheWrite')}</span>
            </a>
          ) : null}

          {/* Previous / Next arrows for quick navigation */}
          <div className="flex items-center rounded-xl bg-card text-card-foreground shadow-sm border border-border overflow-hidden p-0.5">
            <button
              type="button"
              onClick={() => {
                playXboxSound('toggle');
                onPrevEmployee?.();
              }}
              disabled={!onPrevEmployee}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-accent-foreground hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent rounded-lg transition-colors"
              title={t('rhFichePrevious')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="w-[1px] h-4 bg-border" />
            <button
              type="button"
              onClick={() => {
                playXboxSound('toggle');
                onNextEmployee?.();
              }}
              disabled={!onNextEmployee}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-accent-foreground hover:bg-accent disabled:opacity-30 disabled:hover:bg-transparent rounded-lg transition-colors"
              title={t('rhFicheNext')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Horizontal Navigation Tabs (Purchase History, Wishlist, Review, Loyalty Program, etc.) ── */}
      <div className="w-full border-b border-border mt-1">
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar scroll-smooth">
          {COLLABORATEUR_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  playXboxSound('select');
                  onTabChange(tab.key);
                }}
                className={`relative py-3 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-2 ${
                  isActive ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-muted-foreground'
                }`}
              >
                <span>{t(tab.label)}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-warning-500/20 text-warning-500 border border-warning-500/25'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}

                {/* Active Indicator Underline */}
                {isActive && (
                  <motion.div
                    layoutId="collaborateur-tab-active-indicator"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-warning-500 rounded-full"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
