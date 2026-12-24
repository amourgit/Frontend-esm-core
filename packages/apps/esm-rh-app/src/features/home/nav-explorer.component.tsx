import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowRightLeft,
  Award,
  BarChart3,
  Clock,
  FolderTree,
  LayoutGrid,
  ListChecks,
  Network,
  Settings,
  ShieldCheck,
  UserPlus,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { GridMenu, GridMenuItem, GridMenuRow } from '@egen/ui-kit/components/grid/grid-menu';
import { resolveWorkbenchIcon, type SectionNavNode } from '@egen/ui-kit/internal';
import routes from '../../routes.json';

// Arbre de navigation déclaré dans routes.json (extension `rh-rail`, `meta.navTree`) —
// la même source que le rail latéral : domaines → sous-groupes → feuilles routées.
const NAV_TREE: SectionNavNode[] =
  (routes.extensions ?? [])
    .map((ext) => (ext.meta as { navTree?: SectionNavNode[] } | undefined)?.navTree)
    .find((tree): tree is SectionNavNode[] => Array.isArray(tree)) ?? [];

// Icônes des domaines racine (le navTree ne déclare `icon` que sur les feuilles,
// résolues par `resolveWorkbenchIcon` — la whitelist du workbench). Mapping
// présentationnel côté app, par `key` stable du domaine.
const DOMAIN_ICONS: Record<string, LucideIcon> = {
  travail: ListChecks,
  personnel: Users,
  temps: Clock,
  recrutement: UserPlus,
  parcours: ArrowRightLeft,
  performance: Award,
  administration: ShieldCheck,
  organisation: Network,
  pilotage: BarChart3,
  'parametrage-rh': Settings,
  espaces: LayoutGrid,
  transversal: Wrench,
};

const nodeLabel = (t: TFunction, node: SectionNavNode) =>
  node.labelKey ? t(node.labelKey, { defaultValue: node.label }) : node.label;

const nodeDescription = (t: TFunction, node: SectionNavNode) =>
  node.descriptionKey ? t(node.descriptionKey, { defaultValue: node.description ?? '' }) : node.description;

const nodeIcon = (node: SectionNavNode): LucideIcon =>
  resolveWorkbenchIcon(node.icon) ??
  DOMAIN_ICONS[node.key] ??
  ((node.children?.length ?? 0) > 0 ? FolderTree : ArrowRight);

/**
 * Explorateur de navigation RH en grille « bento » — le GridMenu du ui-kit
 * utilisé tel quel (cadre, filets, icône + légende, balayage clip-path), comme
 * la section Réseaux sociaux du sidemenu. Chaque case = un nœud du navTree
 * (domaine → sous-groupe → feuille). Le fil d'Ariane en en-tête permet de
 * revenir à n'importe quel niveau.
 */
export default function NavExplorer() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Pile des nœuds ouverts : [] = domaines racine, sinon enfants du dernier nœud.
  const [path, setPath] = useState<SectionNavNode[]>([]);

  const levelNodes = useMemo(() => (path.length > 0 ? (path[path.length - 1].children ?? []) : NAV_TREE), [path]);

  // Rangées de 5 cases maximum, comme les rangées du bento d'origine.
  const rows = useMemo(() => {
    const chunks: SectionNavNode[][] = [];
    for (let i = 0; i < levelNodes.length; i += 5) chunks.push(levelNodes.slice(i, i + 5));
    return chunks;
  }, [levelNodes]);

  const current = path[path.length - 1];

  const openNode = (node: SectionNavNode) => {
    const children = node.children ?? [];
    if (children.length > 0) {
      setPath((prev) => [...prev, node]);
    } else if (node.route) {
      navigate(`/${node.route}`);
    }
  };

  const breadcrumb = useMemo(
    () => [{ label: t('rhNavExplorerRoot') }, ...path.map((node) => ({ label: nodeLabel(t, node) }))],
    [path, t],
  );

  return (
    <section className="flex w-full flex-col gap-4">
      {/* En-tête : titre + fil d'Ariane + nombre de nœuds du niveau */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-base">
          {breadcrumb.map((crumb, i) => {
            const isCurrent = i === breadcrumb.length - 1;
            return (
              <React.Fragment key={i}>
                {i > 0 && (
                  <span aria-hidden className="text-muted-foreground">
                    /
                  </span>
                )}
                {isCurrent ? (
                  <span aria-current="page" className="font-semibold text-foreground">
                    {crumb.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPath(path.slice(0, i))}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {crumb.label}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {current ? nodeLabel(t, current) : t('rhNavExplorerTitle')}
          </span>
          <span className="text-sm font-medium tabular-nums text-muted-foreground">{levelNodes.length}</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm opacity-70">{t('rhNavExplorerEmpty')}</p>
      ) : (
        <GridMenu className="w-full">
          {rows.map((row, rowIndex) => (
            <GridMenuRow key={rowIndex} columns={row.length}>
              {row.map((node) => {
                const label = nodeLabel(t, node);
                const description = nodeDescription(t, node);
                return (
                  <GridMenuItem
                    key={node.key}
                    icon={nodeIcon(node)}
                    caption={label}
                    label={`${label}${description ? `. ${description}` : ''}`}
                    onSelect={() => openNode(node)}
                  />
                );
              })}
            </GridMenuRow>
          ))}
        </GridMenu>
      )}
    </section>
  );
}
