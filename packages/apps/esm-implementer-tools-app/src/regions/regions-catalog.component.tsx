import React, { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getRegionSystem, useStore } from '@egen-civitas/esm-framework';
import { Input } from '@egen/ui-kit/components/ui/input';
import {
  resolveToolWindow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ZONE_LABELS,
} from '@egen/ui-kit/internal';
import { buildCatalog, filterCatalog, type CatalogEntry, type CatalogOrigin, type OriginKind } from './catalog';
import styles from './regions-catalog.module.css';

const OPTION_PREFIX = 'rail.option.';

/** Zone qu'ouvre une option de rail, et d'où vient ce choix. */
function openingOf(entry: CatalogEntry) {
  if (entry.kind !== 'element' || !entry.id.startsWith(OPTION_PREFIX)) return null;
  const tool = resolveToolWindow(entry.id.slice(OPTION_PREFIX.length));
  return tool ? { zone: ZONE_LABELS[tool.zone], source: tool.zoneSource, available: tool.available } : null;
}

function useOriginLabel() {
  const { t } = useTranslation();
  return (origin: CatalogOrigin | null): string => {
    if (!origin) return t('regionsDefaultPlacement', 'région par défaut');
    const kinds: Record<OriginKind, string> = {
      declaration: t('regionsKindDeclaration', 'déclaration'),
      code: t('regionsKindCode', 'code'),
      app: t('regionsKindApp', 'app'),
      organization: t('regionsKindOrganization', 'organisation'),
      dimension: t('regionsKindDimension', 'dimension'),
      user: t('regionsKindUser', 'utilisateur'),
    };
    return `${kinds[origin.kind]} · ${origin.source}`;
  };
}

/**
 * Catalogue des régions (onglet des Implementer Tools) : toutes les régions et options de l'arbre, leurs groupes
 * (`groupe.*`), et pour chacune qui l'a posée (déclaration, app, couche de configuration). Pour comprendre pourquoi une
 * option est où elle est. Lecture seule : rien n'y modifie l'arbre.
 */
export function RegionsCatalog() {
  const { t } = useTranslation();
  const system = getRegionSystem();
  const state = useStore(system.store);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const originLabel = useOriginLabel();

  const catalog = useMemo(() => {
    const current = system.store.getState();
    return buildCatalog(current, system.resolve({ includeHidden: true }, current), system.resolve({}, current));
    // `state` change à chaque mise à jour du moteur : l'arbre est relu alors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [system, state]);
  const entries = useMemo(() => filterCatalog(catalog.entries, query), [catalog, query]);

  const toggle = (key: string) =>
    setOpen((previous) => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const kindLabel = (entry: CatalogEntry) =>
    entry.group
      ? t('regionsKindGroup', 'groupe')
      : entry.kind === 'region'
        ? t('regionsKindRegion', 'région')
        : t('regionsKindElement', 'élément');

  return (
    <div className={styles.container}>
      <div className={styles.summary} data-testid="regions-summary">
        <span>
          <strong>{catalog.counts.regions}</strong> {t('regionsCountRegions', 'régions')}
        </span>
        <span>
          <strong>{catalog.counts.groups}</strong> {t('regionsCountGroups', 'groupes')}
        </span>
        <span>
          <strong>{catalog.counts.elements}</strong> {t('regionsCountElements', 'éléments')}
        </span>
        <span>
          <strong>{catalog.counts.filtered}</strong> {t('regionsCountFiltered', 'écartés par une règle')}
        </span>
        <span>
          {t('regionsLayers', 'couches')} :{' '}
          <strong>{catalog.layers.length ? catalog.layers.join(' › ') : t('regionsNoLayer', 'aucune')}</strong>
        </span>
      </div>
      <Input
        type="search"
        value={query}
        placeholder={t('regionsSearch', 'Filtrer par identifiant, nom, app ou couche')}
        aria-label={t('regionsSearch', 'Filtrer par identifiant, nom, app ou couche')}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className={styles.scroll}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('regionsColName', 'Nom')}</TableHead>
              <TableHead>{t('regionsColKind', 'Nature')}</TableHead>
              <TableHead>{t('regionsColParent', 'Parent')}</TableHead>
              <TableHead>{t('regionsColPlacedBy', 'Placé par')}</TableHead>
              <TableHead>{t('regionsColOpens', 'Ouvre')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => {
              const key = `${entry.kind}:${entry.id}`;
              const expanded = open.has(key);
              const opening = openingOf(entry);
              return (
                <Fragment key={key}>
                  <TableRow data-testid={`region-row-${entry.id}`}>
                    <TableCell style={{ paddingLeft: `${0.5 + entry.depth * 0.75}rem` }}>
                      <button
                        type="button"
                        className={styles.toggle}
                        aria-expanded={expanded}
                        aria-label={`${entry.name} — ${t('regionsDetails', 'contributions')}`}
                        onClick={() => toggle(key)}
                      >
                        <span className={styles.name}>
                          <span>
                            {entry.name}
                            {entry.hidden && <span className={styles.flag}>{t('regionsHidden', 'masqué')}</span>}
                            {entry.filtered && <span className={styles.flag}>{t('regionsFiltered', 'écarté')}</span>}
                          </span>
                          <span className={styles.id}>{entry.id}</span>
                        </span>
                      </button>
                    </TableCell>
                    <TableCell>
                      <span className={styles.kind} data-kind={entry.group ? 'group' : entry.kind}>
                        {kindLabel(entry)}
                      </span>
                    </TableCell>
                    <TableCell className={styles.id}>{entry.parent ?? '—'}</TableCell>
                    <TableCell>{originLabel(entry.placedBy)}</TableCell>
                    <TableCell>
                      {opening ? (
                        <>
                          {opening.zone}{' '}
                          <span className={styles.muted}>
                            ({t(`regionsOpening_${opening.source}`, openingSourceLabel(opening.source))})
                          </span>
                          {!opening.available && (
                            <span className={styles.flag}>{t('regionsUnavailable', 'indisponible')}</span>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  </TableRow>
                  {expanded && (
                    <TableRow data-testid={`region-details-${entry.id}`}>
                      <TableCell colSpan={5}>
                        <ul className={styles.origins}>
                          {entry.origins.length === 0 && (
                            <li className={styles.muted}>
                              {t('regionsNoOrigin', 'aucune contribution : région par défaut')}
                            </li>
                          )}
                          {entry.origins.map((origin, index) => (
                            <li
                              key={`${origin.source}:${index}`}
                              className={origin === entry.placedBy ? styles.winner : undefined}
                            >
                              <span>{originLabel(origin)}</span>
                              {origin.rank !== undefined && (
                                <span className={styles.muted}>
                                  {t('regionsRank', 'rang')} {origin.rank}
                                </span>
                              )}
                              <span className={styles.muted}>{origin.fields.join(', ')}</span>
                              {origin.parent !== undefined && (
                                <span>→ {origin.parent ?? t('regionsDetached', 'détaché')}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
        {catalog.orphans.length > 0 && (
          <p className={styles.muted}>
            {t('regionsOrphans', 'Éléments en attente d’une région')} : {catalog.orphans.join(', ')}
          </p>
        )}
      </div>
    </div>
  );
}

/** D'où vient la zone ouverte par une option (voir `resolveOpening` du plan de travail). */
function openingSourceLabel(source: string): string {
  switch (source) {
    case 'option':
      return 'choix pour l’option';
    case 'group':
      return 'choix pour le groupe';
    case 'declared':
      return 'déclarée par l’app';
    default:
      return 'selon le groupe';
  }
}
