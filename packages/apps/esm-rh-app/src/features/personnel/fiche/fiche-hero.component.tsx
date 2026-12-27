import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import { type DirectoryEmployee } from '../data/directory-data';
import { ServiceStatusIcon } from '../service-status-icon.component';
import { playXboxSound } from '@egen/ui-kit/internal';

interface FicheHeroProps {
  employee: DirectoryEmployee;
  onPrevEmployee?: () => void;
  onNextEmployee?: () => void;
}

/** En-tête « hero » de la fiche : identité, statut et actions, sur un panneau dégradé du thème. */
export function FicheHero({ employee, onPrevEmployee, onNextEmployee }: FicheHeroProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleBack = () => {
    playXboxSound('back');
    navigate('/rh/personnes');
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 px-5 py-5 sm:gap-6 sm:px-8 sm:py-7">
        <button
          type="button"
          onClick={handleBack}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-foreground/70 bg-transparent text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          title={t('rhFicheBack')}
          aria-label={t('rhFicheBack')}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="relative shrink-0">
          <img
            src={employee.avatar}
            alt={employee.fullName}
            className="h-20 w-20 rounded-full object-cover sm:h-24 sm:w-24"
          />
          <span
            className={`absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-background ${
              employee.status !== 'available' ? 'bg-muted-foreground' : 'bg-success-500'
            }`}
            title={employee.statusLabel}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {employee.fullName}
            </h1>
            {employee.outOfService ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">
                <ServiceStatusIcon state="out-of-service" className="h-3.5 w-3.5" />
                {t('rhOutOfService')}
              </span>
            ) : null}
            {employee.badge ? (
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground">
                {employee.badge}
              </span>
            ) : null}
          </div>

          <p className="mt-1 truncate text-sm text-muted-foreground sm:text-base">
            {employee.role}
            {employee.department !== '—' ? ` · ${employee.department}` : ''}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-success-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-success-500" />
              {employee.statusLabel}
            </span>
            <span className="text-border">•</span>
            <span className="font-mono">
              {t('rhFicheStaffId')} <strong className="font-semibold text-foreground">{employee.extension}</strong>
            </span>
            {employee.dimension !== '—' ? (
              <>
                <span className="text-border">•</span>
                <span>{employee.dimension}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {employee.email ? (
            <a
              href={`mailto:${employee.email}`}
              className="inline-flex items-center gap-2 rounded-lg border border-foreground/70 bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5"
            >
              <Mail className="h-4 w-4" />
              {t('rhCommonEmail')}
            </a>
          ) : null}
          {onPrevEmployee ? (
            <button
              type="button"
              onClick={onPrevEmployee}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/70 bg-transparent text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
              title={t('rhFichePrevious')}
              aria-label={t('rhFichePrevious')}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : null}
          {onNextEmployee ? (
            <button
              type="button"
              onClick={onNextEmployee}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/70 bg-transparent text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
              title={t('rhFicheNext')}
              aria-label={t('rhFicheNext')}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
