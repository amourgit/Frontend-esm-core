import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { BarChart3, Calendar, Clock, FileCheck, FileText, Network, User, Users, type LucideIcon } from 'lucide-react';
import { FicheSection } from './fiche-section.component';

interface Shortcut {
  to: string;
  icon: LucideIcon;
  labelKey: string;
}

/** Raccourcis vers les modules RH — les « My Apps and links » de la fiche. */
const SHORTCUTS: Shortcut[] = [
  { to: '/rh/conges', icon: Calendar, labelKey: 'navLeaves' },
  { to: '/rh/documents', icon: FileText, labelKey: 'navDocuments' },
  { to: '/rh/temps', icon: Clock, labelKey: 'navTime' },
  { to: '/rh/equipe', icon: Users, labelKey: 'navMyTeam' },
  { to: '/rh/validations', icon: FileCheck, labelKey: 'navValidations' },
  { to: '/rh/moi', icon: User, labelKey: 'navMySituation' },
  { to: '/rh/organisation', icon: Network, labelKey: 'navOrganisation' },
  { to: '/rh/rapports', icon: BarChart3, labelKey: 'navReports' },
];

export function FicheRaccourcis() {
  const { t } = useTranslation();

  return (
    <FicheSection title={t('rhFicheShortcuts')}>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SHORTCUTS.map(({ to, icon: Icon, labelKey }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-col items-center gap-2 rounded-lg border border-foreground/70 bg-transparent px-2 py-3 text-center transition-colors hover:bg-foreground/5"
          >
            <Icon className="h-6 w-6 text-muted-foreground transition-colors group-hover:text-foreground" />
            <span className="w-full truncate text-[11px] font-medium leading-tight text-muted-foreground group-hover:text-foreground">
              {t(labelKey)}
            </span>
          </Link>
        ))}
      </div>
    </FicheSection>
  );
}
