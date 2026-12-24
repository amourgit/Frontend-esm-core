import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { type DirectoryEmployee, getEmployeeUuid } from '../data/directory-data';
import { RhEmpty } from '../../../shared/rh-page-state';
import { FicheSection } from './fiche-section.component';

const MAX_COLLEAGUES = 5;

function ColleagueRow({ employee }: { employee: DirectoryEmployee }) {
  return (
    <Link
      to={`/rh/personnes/${getEmployeeUuid(employee)}`}
      className="group flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent"
    >
      <img src={employee.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{employee.fullName}</span>
        <span className="block truncate text-xs text-muted-foreground">{employee.role}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  );
}

/** Manager et collègues de la même unité — version RH de « People search ». */
export function FicheEquipe({ employee, employees }: { employee: DirectoryEmployee; employees: DirectoryEmployee[] }) {
  const { t } = useTranslation();

  const manager = employee.manager
    ? employees.find((e) => e.id !== employee.id && e.fullName === employee.manager)
    : undefined;

  const colleagues = employees.filter(
    (e) => e.id !== employee.id && employee.group !== '—' && e.group === employee.group && e.status !== 'offline',
  );

  const visibleColleagues = colleagues.slice(0, MAX_COLLEAGUES);

  return (
    <FicheSection title={t('rhFicheTeam')}>
      {manager ? (
        <div className="mb-3">
          <p className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t('rhFicheManager')}
          </p>
          <ColleagueRow employee={manager} />
        </div>
      ) : null}

      {visibleColleagues.length === 0 && !manager ? (
        <RhEmpty title={t('rhCommonEmpty')} />
      ) : (
        <div>
          <p className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t('rhFicheColleagues')}
          </p>
          <ul className="flex flex-col">
            {visibleColleagues.map((colleague) => (
              <li key={colleague.id}>
                <ColleagueRow employee={colleague} />
              </li>
            ))}
          </ul>
          {colleagues.length > MAX_COLLEAGUES ? (
            <Link
              to="/rh/equipe"
              className="mt-1 inline-flex items-center gap-1 px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t('rhFicheSeeAllTeam', { count: colleagues.length - MAX_COLLEAGUES })}
            </Link>
          ) : null}
        </div>
      )}
    </FicheSection>
  );
}
