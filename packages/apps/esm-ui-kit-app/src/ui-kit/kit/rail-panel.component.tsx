import '../../tailwind.tw.css';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@egen-civitas/esm-navigation';
import { uiKitFamilies } from './groups';

// =============================================================================
//  RailPanel — fenêtre d'outils « UI Kit » de la zone droite
//
//  Contenu de l'extension `shell-rail-right-slot` (rail droit, global par
//  nature — bouton permanent quelle que soit l'app active). La zone droite
//  dédiée affiche ce panneau quand le bouton est actif : les groupes de la
//  vitrine, rangés par famille (Composants = sections du registry dans l'ordre
//  de ses couches ; Démos) avec leur nombre de fiches (kit/taxonomy.ts). Un clic
//  navigue vers `ui-kit/<groupe>` dans la zone principale.
// =============================================================================

/** Groupe actif lu depuis l'URL (`<spaBase>/ui-kit/<groupe>[/<nom>]`). */
const activeGroupFromLocation = (): string => {
  const segments = window.location.pathname.split('/').filter(Boolean);
  const kitIndex = segments.lastIndexOf('ui-kit');
  return kitIndex >= 0 ? (segments[kitIndex + 1] ?? '') : '';
};

const RailPanel: React.FC = () => {
  const { t } = useTranslation();
  const [active, setActive] = useState(activeGroupFromLocation);

  useEffect(() => {
    const onChange = () => setActive(activeGroupFromLocation());
    window.addEventListener('popstate', onChange);
    window.addEventListener('single-spa:routing-event', onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener('single-spa:routing-event', onChange);
    };
  }, []);

  const go = (groupId: string) =>
    navigate({ to: groupId ? `\${egenSpaBase}/ui-kit/${groupId}` : '${egenSpaBase}/ui-kit' });

  return (
    <nav aria-label={t('uiKitRailTitle', 'UI Kit')} className="flex h-full flex-col gap-1 overflow-y-auto p-2">
      <button
        type="button"
        onClick={() => go('')}
        className={`rounded-md px-3 py-2 text-left text-sm transition-colors ${
          active === ''
            ? 'bg-accent font-medium text-accent-foreground'
            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
        }`}
      >
        {t('uiKitAllGroups', 'Vue d’ensemble')}
      </button>
      {uiKitFamilies.map((family) => (
        <div key={family.id} role="group" aria-label={family.label} className="mt-2 flex flex-col gap-1">
          <span className="px-3 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {family.label}
          </span>
          {family.groups.map((group) => (
            <button
              key={group.id}
              type="button"
              title={group.description}
              onClick={() => go(group.id)}
              className={`flex items-center justify-between rounded-md px-3 py-1.5 text-left text-sm transition-colors ${
                active === group.id
                  ? 'bg-accent font-medium text-accent-foreground'
                  : group.entries.length === 0
                    ? 'text-muted-foreground/60 hover:bg-accent/60 hover:text-foreground'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              }`}
            >
              <span className="truncate">{group.label}</span>
              <span className="ml-2 shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {group.entries.length}
              </span>
            </button>
          ))}
        </div>
      ))}
      <button
        type="button"
        onClick={() => go('framework')}
        className={`mt-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
          active === 'framework'
            ? 'bg-accent font-medium text-accent-foreground'
            : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
        }`}
      >
        {t('uiKitFrameworkGroup', 'Framework (styleguide)')}
      </button>
    </nav>
  );
};

export default RailPanel;
