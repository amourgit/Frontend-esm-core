import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { ConfigurableLink, useConfig } from '@egen-civitas/esm-framework';
import { resolveWorkbenchIcon } from '@egen/ui-kit/internal';
import { CoinRackSelector, type CoinItem } from '@egen/ui-kit/components/media/coin-rack-selector';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Input } from '@egen/ui-kit/components/ui/input';
import { type Application, useApplicationCatalog } from '../catalog/application-catalog';
import { type ConfigSchema } from '../config-schema';

// =============================================================================
//  PAGE « TOUTES LES APPLICATIONS » (route `apps`)
//
//  Grille 3D du CoinRackSelector : toutes les applications sont visibles, nom sous chaque pièce ; un clic ouvre.
//  Recherche et filtre internes / externes au-dessus.
// =============================================================================

type Filter = 'all' | 'internal' | 'external';

const CELL_WIDTH = 170;
const ROW_HEIGHT = 185;
const MAX_COLUMNS = 6;

/** Couleur stable par application, prise dans la palette graphique du thème. */
const colorOf = (id: string) => {
  const hash = [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 0);
  return `var(--chart-${(hash % 5) + 1}, var(--primary))`;
};

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const hrefOf = (app: Application) => (app.route ? `${window.getEgenSpaBase()}${app.route}` : app.url);

function useColumns() {
  const ref = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(4);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth) {
        setColumns(Math.min(MAX_COLUMNS, Math.max(2, Math.floor(element.clientWidth / CELL_WIDTH))));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, columns] as const;
}

const ApplicationsPage: React.FC = () => {
  const { t } = useTranslation();
  const config = useConfig<ConfigSchema>();
  const { applications, loading } = useApplicationCatalog();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [ref, maxColumns] = useColumns();

  const visible = useMemo(() => {
    const needle = normalize(query.trim());
    return applications.filter(
      (app) =>
        (filter === 'all' || (filter === 'internal') === (app.source === 'internal')) &&
        (!needle || normalize(`${app.name} ${app.description ?? ''}`).includes(needle)),
    );
  }, [applications, filter, query]);

  const items: CoinItem<Application>[] = visible.map((app) => {
    const Icon = resolveWorkbenchIcon(app.icon);
    return {
      id: app.id,
      label: app.name,
      description:
        app.description ??
        (app.source === 'internal' ? t('internalApp', 'Application interne') : t('externalApp', 'Application externe')),
      color: colorOf(app.id),
      icon: app.iconUrl ?? (Icon ? <Icon /> : undefined),
      href: hrefOf(app),
      target: app.source === 'link' ? '_blank' : undefined,
      data: app,
    };
  });

  const columns = Math.min(maxColumns, Math.max(items.length, 1));
  const rows = Math.ceil(items.length / columns);
  const filters: Array<[Filter, string]> = [
    ['all', t('allApplications', 'Toutes')],
    ['internal', t('internalApps', 'Internes')],
    ['external', t('externalApps', 'Externes')],
  ];

  return (
    <main className="flex min-h-full w-full flex-col bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-4 pt-6 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('applications', 'Applications')}</h1>
          <p className="text-sm text-muted-foreground" role="status">
            {loading
              ? t('loadingApplications', 'Chargement des applications…')
              : `${visible.length} / ${applications.length}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('searchApplications', 'Rechercher une application')}
              aria-label={t('searchApplications', 'Rechercher une application')}
              className="w-64 pl-9"
            />
          </div>
          {filters.map(([value, name]) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? 'default' : 'outline'}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {name}
            </Button>
          ))}
        </div>
      </header>

      <div ref={ref} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 sm:px-6">
        <CoinRackSelector<Application>
          items={items}
          variant={config?.applicationsVariant ?? 'gallery'}
          layoutOptions={{ columns, spacing: 1.15 }}
          height={Math.max(420, rows * ROW_HEIGHT + 120)}
          defaultIndex={0}
          autoPlay={false}
          itemLabels
          label="card"
          interaction={{ activateOnClick: 'any', selectOn: 'hover', drag: false, hoverLift: 0, parallax: 0.3 }}
          labels={{ list: t('applications', 'Applications') }}
          emptyState={
            <p className="py-16 text-center text-sm text-muted-foreground">
              {loading
                ? t('loadingApplications', 'Chargement des applications…')
                : t('noApplicationFound', 'Aucune application ne correspond à votre recherche.')}
            </p>
          }
          renderLink={(props, item) =>
            item.data?.route ? (
              <ConfigurableLink
                to={`\${egenSpaBase}/${item.data.route}`}
                className={props.className}
                onFocus={props.onFocus}
                aria-current={props['aria-current']}
                onBeforeNavigate={props.onClick}
              >
                {props.children}
              </ConfigurableLink>
            ) : (
              <a {...props} />
            )
          }
        />
      </div>
    </main>
  );
};

export default ApplicationsPage;
