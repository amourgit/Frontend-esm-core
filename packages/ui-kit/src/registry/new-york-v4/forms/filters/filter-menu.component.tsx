/**
 * FilterMenu — filtres groupés en compartiments visibles
 * ============================================================================
 * Alternative UI à <FilterBar> : là où la barre empile des segments
 * champ/opérateur/valeur, ce composant présente chaque famille filtrable
 * comme un compartiment (groupe repliable) listant ses options en cases à
 * cocher, avec les sélections actives résumées en chips amovibles en haut.
 *
 * Le fichier est organisé en trois parties :
 *
 *   1. Types + composant <FilterMenu> — le moteur d'affichage. Il ne connaît
 *      rien du métier : on lui donne des `FilterMenuGroup[]` (id, libellé,
 *      options, préfixe de chip, icône, état initial) et un état
 *      `FilterMenuValue` (ids d'options cochées par groupe), contrôlé ou non.
 *
 *   2. Pont avec le "filtre avancé" (`FilterSchema` / `Filter[]` de
 *      filter-bar.component) : `buildFilterMenuGroups` et `useFilterMenu`
 *      traduisent un schéma JSON en compartiments et convertissent les
 *      sélections en `Filter[]` (`is_any_of`) compatibles avec
 *      `createFilterPredicate` / `matchesFilters`. Les filtres portant sur
 *      des champs non-listés (texte, nombre, date, ou gérés par FilterBar)
 *      sont préservés tels quels.
 *
 * Couleurs : aucune couleur codée en dur — tout passe par des variables
 * `--fm-*` définies dans la section 1 et calées sur les tokens du thème
 * (`--foreground`, `--muted-foreground`, `--card`, `--primary`…), comme
 * `--fb-*` pour FilterBar. Le mode sombre suit automatiquement.
 */

import * as React from 'react';
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import type { Filter, FilterSchema } from './filter-bar.component';

/* ============================================================================
 * 1. TYPES + COMPOSANT <FilterMenu>
 * ==========================================================================*/

export interface FilterMenuOption {
  id: string;
  label: string;
}

export interface FilterMenuGroup {
  id: string;
  label: string;
  options: FilterMenuOption[];
  /** Mis devant le libellé de l'option sur sa chip, ex : « Score : » → « Score : 80–90 ». */
  chipPrefix?: string;
  /** Icône affichée dans l'en-tête du compartiment. */
  icon?: React.ReactNode;
  /** Compartiment déplié au montage (prioritaire sur `defaultOpen` global). */
  defaultOpen?: boolean;
  /** `false` = compartiment toujours ouvert, sans chevron ni repli. */
  collapsible?: boolean;
}

/** Ids d'options cochées par id de groupe. */
export type FilterMenuValue = Record<string, string[]>;

export interface FilterMenuLabels {
  title?: string;
  clear?: string;
  removeChip?: (label: string) => string;
  navigateHint?: string;
  selectHint?: string;
  picked?: (count: number) => string;
}

export interface FilterMenuProps {
  groups: FilterMenuGroup[];
  /** Valeur contrôlée. */
  value?: FilterMenuValue;
  /** Valeur initiale en mode non contrôlé. */
  defaultValue?: FilterMenuValue;
  onChange?: (value: FilterMenuValue) => void;
  /** Groupes dépliés au départ — par défaut le premier. */
  defaultOpen?: string[];
  labels?: FilterMenuLabels;
  className?: string;
}

type Row =
  { kind: 'group'; group: FilterMenuGroup } | { kind: 'option'; group: FilterMenuGroup; option: FilterMenuOption };

const DEFAULT_LABELS: Required<FilterMenuLabels> = {
  title: 'Filtres',
  clear: 'Tout effacer',
  removeChip: (label: string) => `Retirer ${label}`,
  navigateHint: 'Pour naviguer',
  selectHint: 'Pour sélectionner',
  picked: (count: number) => `${count} filtre${count === 1 ? '' : 's'}`,
};

export function FilterMenu({
  groups,
  value,
  defaultValue = {},
  onChange,
  defaultOpen,
  labels,
  className,
}: FilterMenuProps) {
  const l = { ...DEFAULT_LABELS, ...labels };
  const [inner, setInner] = useState<FilterMenuValue>(defaultValue);
  const picked = value ?? inner;
  const [open, setOpen] = useState<Set<string>>(() => {
    const initial = defaultOpen ?? groups.filter((g) => g.defaultOpen).map((g) => g.id);
    const resolved = initial.length ? initial : groups.slice(0, 1).map((g) => g.id);
    // Les compartiments non repliables sont toujours ouverts.
    for (const g of groups) if (g.collapsible === false) resolved.push(g.id);
    return new Set(resolved);
  });
  const [focus, setFocus] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const chipsInner = useRef<HTMLDivElement>(null);
  const chipsOuter = useSmoothHeight(chipsInner);

  const commit = (next: FilterMenuValue) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const isOn = (g: string, o: string) => picked[g]?.includes(o) ?? false;
  const toggle = (g: string, o: string) => {
    const cur = picked[g] ?? [];
    commit({
      ...picked,
      [g]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o],
    });
  };
  const toggleGroup = (g: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });

  // Chips dans l'ordre des groupes et de leurs options.
  const chips = groups.flatMap((g) =>
    g.options
      .filter((o) => isOn(g.id, o.id))
      .map((o) => ({
        group: g,
        option: o,
        label: `${g.chipPrefix ?? ''}${o.label}`,
      })),
  );

  // Tout ce que les flèches peuvent atteindre, de haut en bas.
  const rows: Row[] = groups.flatMap((g) => [
    { kind: 'group', group: g } as Row,
    ...(open.has(g.id) ? g.options.map((o) => ({ kind: 'option', group: g, option: o }) as Row) : []),
  ]);
  const keyOf = (r: Row) => (r.kind === 'group' ? `g:${r.group.id}` : `o:${r.group.id}:${r.option.id}`);

  const moveTo = (key: string) => {
    setFocus(key);
    listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = rows.findIndex((r) => keyOf(r) === focus);
    const row = rows[i];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))] ?? rows[0];
      moveTo(keyOf(next));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      moveTo(keyOf(rows[e.key === 'Home' ? 0 : rows.length - 1]));
    } else if (row && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const g = row.group.id;
      if (row.group.collapsible === false) return;
      if (e.key === 'ArrowRight' && !open.has(g)) toggleGroup(g);
      if (e.key === 'ArrowLeft') {
        if (open.has(g)) toggleGroup(g);
        moveTo(`g:${g}`);
      }
    } else if (row && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      if (row.kind === 'group') {
        if (row.group.collapsible !== false) toggleGroup(row.group.id);
      } else {
        toggle(row.group.id, row.option.id);
      }
    }
  };

  return (
    <div className={['ui-fm', className].filter(Boolean).join(' ')}>
      {/*
        Tokens locaux calés sur le thème (même approche que `--fb-*` de
        FilterBar) : aucune couleur en dur, le sombre suit automatiquement.
      */}
      <style>{`
.ui-fm {
  --fm-tray: color-mix(in oklab, var(--foreground) 4%, var(--card));
  --fm-card: var(--popover, var(--card));
  --fm-card-line: var(--border);
  --fm-ink: var(--foreground);
  --fm-text: var(--foreground);
  --fm-muted: var(--muted-foreground);
  --fm-chip: color-mix(in oklab, var(--foreground) 5%, transparent);
  --fm-chip-hover: color-mix(in oklab, var(--foreground) 9%, transparent);
  --fm-box: color-mix(in oklab, var(--foreground) 6%, transparent);
  --fm-box-line: var(--border);
  --fm-check: var(--primary-foreground);
  --fm-row-hover: color-mix(in oklab, var(--foreground) 6%, transparent);
  --fm-kbd: var(--card);
  --fm-focus: var(--primary);
  --fm-shadow: 0 1px 2px color-mix(in oklab, var(--foreground) 8%, transparent);
  --fm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  width: 100%;
  max-width: 420px;
  padding: 6px;
  border-radius: 24px;
  background: var(--fm-tray);
  font-family: inherit;
  color: var(--fm-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-fm *, .ui-fm *::before, .ui-fm *::after { box-sizing: border-box; }
.ui-fm button { font: inherit; color: inherit; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.ui-fm button:focus-visible { outline: 2px solid var(--fm-focus); outline-offset: 2px; }

.ui-fm__card {
  padding: 16px 16px 10px;
  border: 1px solid var(--fm-card-line);
  border-radius: 20px;
  background: var(--fm-card);
  box-shadow: var(--fm-shadow);
}

/* ---------- Header ---------- */

.ui-fm__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 2px; }
.ui-fm__title { font-size: 15px; font-weight: 600; letter-spacing: -0.01em; }
.ui-fm__icon { display: inline-flex; color: var(--fm-muted); }
.ui-fm__clear {
  padding: 4px 6px;
  margin-right: -6px !important;
  border: 0;
  border-radius: 8px;
  background: none;
  font-size: 13px;
  color: var(--fm-muted) !important;
  transition: color 160ms ease, background-color 160ms ease, opacity 200ms ease;
}
.ui-fm__clear:hover:not(:disabled) { color: var(--fm-ink) !important; background: var(--fm-row-hover); }
.ui-fm__clear:disabled { opacity: 0.45; cursor: default; }

/* ---------- Chips ---------- */

.ui-fm__chips-outer { overflow: hidden; }
.ui-fm__chips-outer[data-smooth] { transition: height 320ms var(--fm-ease); }
.ui-fm__chips { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 12px; }
.ui-fm__chips:empty { padding-top: 0; }
.ui-fm__chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: 30px;
  padding: 0 4px 0 11px;
  border-radius: 10px;
  background: var(--fm-chip);
  font-size: 13px;
  color: var(--fm-text);
  white-space: nowrap;
  animation: ui-fm-chip-in 260ms var(--fm-ease) both;
}
.ui-fm__chip button {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--fm-muted);
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-fm__chip button:hover { background: var(--fm-chip-hover); color: var(--fm-ink); }
.ui-fm__chip svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }

/* ---------- Compartiments ---------- */

.ui-fm__groups { display: grid; padding-top: 6px; }
.ui-fm__group-head {
  display: flex;
  align-items: center;
  gap: 7px;
  width: calc(100% + 12px);
  min-height: 36px;
  margin: 2px -6px 0 !important;
  padding: 4px 8px 4px 6px;
  border: 0;
  border-radius: 10px;
  background: none;
  text-align: left;
  transition: background-color 160ms ease;
}
.ui-fm__group-head:hover { background: var(--fm-row-hover); }
.ui-fm__group-head[aria-disabled="true"] { cursor: default; }
.ui-fm__chevron {
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: var(--fm-text);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: rotate(-90deg);
  transition: transform 260ms var(--fm-ease);
}
.ui-fm__group[data-open] .ui-fm__chevron { transform: none; }
.ui-fm__group-icon { display: inline-flex; flex: none; color: var(--fm-muted); }
.ui-fm__group-label { font-size: 14px; font-weight: 500; }
.ui-fm__group-count { font-size: 12.5px; color: var(--fm-muted); font-variant-numeric: tabular-nums; }
.ui-fm__group-picked { margin-left: auto; font-size: 12.5px; color: var(--fm-muted); }

.ui-fm__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 320ms var(--fm-ease);
}
.ui-fm__group[data-open] .ui-fm__panel { grid-template-rows: 1fr; }
.ui-fm__panel-inner {
  min-height: 0;
  overflow: hidden;
  display: grid;
  gap: 1px;
  padding: 0 0 0;
  opacity: 0;
  transition: opacity 220ms ease, padding 320ms var(--fm-ease);
}
.ui-fm__group[data-open] .ui-fm__panel-inner { opacity: 1; padding: 2px 0 6px; }

.ui-fm__option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: calc(100% + 12px);
  min-height: 34px;
  margin: 0 -6px !important;
  padding: 4px 6px;
  border: 0;
  border-radius: 10px;
  background: none;
  font-size: 14px;
  color: var(--fm-text) !important;
  text-align: left;
  transition: background-color 160ms ease;
}
.ui-fm__option:hover { background: var(--fm-row-hover); }
.ui-fm__option:focus-visible { outline-offset: -2px; }
.ui-fm__box {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex: none;
  border-radius: 6px;
  background: var(--fm-box);
  box-shadow: inset 0 0 0 1px var(--fm-box-line);
  transition: background-color 180ms ease, box-shadow 180ms ease;
}
.ui-fm__box svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: var(--fm-check);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 20;
  stroke-dashoffset: 20;
  transition: stroke-dashoffset 260ms var(--fm-ease);
}
.ui-fm__option[aria-checked="true"] .ui-fm__box { background: var(--fm-ink); box-shadow: inset 0 0 0 1px var(--fm-ink); }
.ui-fm__option[aria-checked="true"] .ui-fm__box svg { stroke-dashoffset: 0; }

/* ---------- Indices clavier sur le plateau ---------- */

.ui-fm__hints { display: flex; justify-content: space-between; gap: 12px; padding: 10px 8px 4px; }
.ui-fm__hint { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--fm-text); }
.ui-fm__hint kbd {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--fm-kbd);
  box-shadow: 0 0 0 1px var(--fm-card-line), 0 1px 1px color-mix(in oklab, var(--foreground) 6%, transparent);
}
.ui-fm__hint kbd:last-of-type { margin-right: 4px; }
.ui-fm__hint svg { width: 13px; height: 13px; fill: none; stroke: var(--fm-text); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }

@keyframes ui-fm-chip-in { from { opacity: 0; transform: scale(0.9); } }

@media (prefers-reduced-motion: reduce) {
  .ui-fm__chips-outer[data-smooth], .ui-fm__panel, .ui-fm__panel-inner, .ui-fm__chevron, .ui-fm__box svg { transition: none; }
  .ui-fm__chip { animation: none; }
}
`}</style>

      <div className="ui-fm__card">
        <div className="ui-fm__head">
          <span className="ui-fm__title">{l.title}</span>
          <button type="button" className="ui-fm__clear" disabled={chips.length === 0} onClick={() => commit({})}>
            {l.clear}
          </button>
        </div>

        {/* Filtres actifs — le plateau glisse à sa nouvelle hauteur */}
        <div className="ui-fm__chips-outer" ref={chipsOuter}>
          <div className="ui-fm__chips" ref={chipsInner} aria-live="polite">
            {chips.map((c) => (
              <span key={`${c.group.id}:${c.option.id}`} className="ui-fm__chip">
                {c.label}
                <button
                  type="button"
                  aria-label={l.removeChip(c.label)}
                  onClick={() => toggle(c.group.id, c.option.id)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="ui-fm__groups" ref={listRef} onKeyDown={onKeyDown}>
          {groups.map((g) => {
            const isOpen = g.collapsible === false || open.has(g.id);
            const count = picked[g.id]?.length ?? 0;
            const gKey = `g:${g.id}`;
            return (
              <section key={g.id} className="ui-fm__group" data-open={isOpen ? '' : undefined}>
                <button
                  type="button"
                  className="ui-fm__group-head"
                  data-key={gKey}
                  tabIndex={focus === gKey || (focus === null && g === groups[0]) ? 0 : -1}
                  aria-expanded={g.collapsible === false ? undefined : isOpen}
                  aria-controls={`${g.id}-options`}
                  aria-disabled={g.collapsible === false || undefined}
                  onFocus={() => setFocus(gKey)}
                  onClick={() => g.collapsible !== false && toggleGroup(g.id)}
                >
                  {g.collapsible !== false && (
                    <svg className="ui-fm__chevron" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6.5 9.5 12 15l5.5-5.5" />
                    </svg>
                  )}
                  {g.icon && (
                    <span className="ui-fm__group-icon" aria-hidden="true">
                      {g.icon}
                    </span>
                  )}
                  <span className="ui-fm__group-label">{g.label}</span>
                  <span className="ui-fm__group-count">{g.options.length}</span>
                  <span className="ui-fm__group-picked" aria-live="polite">
                    {count > 0 ? l.picked(count) : ''}
                  </span>
                </button>
                {/* S'ouvre et se referme en animant sa ligne de grille de 0 à la hauteur du contenu */}
                <div className="ui-fm__panel" id={`${g.id}-options`} role="group" aria-label={g.label}>
                  <div className="ui-fm__panel-inner">
                    {g.options.map((o) => {
                      const key = `o:${g.id}:${o.id}`;
                      const on = isOn(g.id, o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          className="ui-fm__option"
                          data-key={key}
                          tabIndex={isOpen && focus === key ? 0 : -1}
                          onFocus={() => setFocus(key)}
                          onClick={() => toggle(g.id, o.id)}
                        >
                          <span className="ui-fm__box" aria-hidden="true">
                            <svg viewBox="0 0 24 24">
                              <path d="m6 12.5 4 4 8-9" />
                            </svg>
                          </span>
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <div className="ui-fm__hints" aria-hidden="true">
        <span className="ui-fm__hint">
          <kbd>
            <svg viewBox="0 0 24 24">
              <path d="M12 5v14m0 0-5-5m5 5 5-5" />
            </svg>
          </kbd>
          <kbd>
            <svg viewBox="0 0 24 24">
              <path d="M12 19V5m0 0-5 5m5-5 5 5" />
            </svg>
          </kbd>
          {l.navigateHint}
        </span>
        <span className="ui-fm__hint">
          <kbd>
            <svg viewBox="0 0 24 24">
              <path d="M18 6v6.5a2 2 0 0 1-2 2H7m0 0 3.5-3.5M7 14.5 10.5 18" />
            </svg>
          </kbd>
          {l.selectHint}
        </span>
      </div>
    </div>
  );
}

/** Le plateau extérieur suit la hauteur du plateau intérieur, avec transition après la première frame. */
function useSmoothHeight(inner: RefObject<HTMLElement | null>) {
  const outer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const sync = () => {
      o.style.height = `${i.offsetHeight}px`;
    };
    sync();
    // jsdom / environnements sans ResizeObserver : le plateau garde sa hauteur naturelle.
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(i);
    const frame = requestAnimationFrame(() => o.setAttribute('data-smooth', ''));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [inner]);
  return outer;
}

/* ============================================================================
 * 2. PONT AVEC LE FILTRE AVANCÉ — FilterSchema / Filter[] → compartiments
 * ==========================================================================*/

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `f_${Math.random().toString(36).slice(2, 9)}`;

/** Options Oui/Non par défaut pour un champ `boolean` du schéma (miroir de DEFAULT_BOOLEAN_OPTIONS). */
const BOOLEAN_MENU_OPTIONS: FilterMenuOption[] = [
  { id: 'true', label: 'Oui' },
  { id: 'false', label: 'Non' },
];

/**
 * Champs du schéma proposables en compartiments : uniquement les listes à
 * options connues (select statique ou booléen). Les champs texte/nombre/date
 * et les select à chargement distant (`loadOptions`) restent l'affaire de
 * <FilterBar> — un compartiment n'a pas d'éditeur de valeur libre.
 */
function isMenuField(field: FilterSchema['fields'][number]): boolean {
  if (field.type === 'boolean') return true;
  return field.type === 'select' && !!field.options;
}

/**
 * Traduit un `FilterSchema` (filtre avancé) + l'état courant des filtres en
 * `FilterMenuGroup[]`. La cascade statique (`optionsByParent`) est résolue
 * avec les valeurs déjà choisies, comme `buildFilterFields`.
 */
export function buildFilterMenuGroups(schema: FilterSchema, filters: Filter[]): FilterMenuGroup[] {
  const parentValuesOf = (fieldId: string) => filters.find((f) => f.field === fieldId)?.values ?? [];

  return schema.fields.filter(isMenuField).map((f) => {
    if (f.type === 'boolean') {
      return {
        id: f.id,
        label: f.label,
        icon: f.icon,
        options: f.options ? f.options.map((o) => ({ id: o.value, label: o.label })) : BOOLEAN_MENU_OPTIONS,
      };
    }
    const parentVals = f.dependsOn ? parentValuesOf(f.dependsOn) : [];
    const raw = f.optionsByParent ? parentVals.flatMap((pv) => f.optionsByParent?.[pv] ?? []) : (f.options ?? []);
    return {
      id: f.id,
      label: f.label,
      icon: f.icon,
      options: raw.map((o) => ({ id: o.value, label: o.label })),
    };
  });
}

/** `Filter[]` → `FilterMenuValue` : les valeurs cochées de chaque champ géré. */
export function filtersToMenuValue(groups: FilterMenuGroup[], filters: Filter[]): FilterMenuValue {
  const value: FilterMenuValue = {};
  for (const g of groups) {
    const found = filters.find((f) => f.field === g.id);
    if (found && found.values.length) value[g.id] = [...found.values];
  }
  return value;
}

/**
 * `FilterMenuValue` → `Filter[]` : chaque groupe coché devient un filtre
 * `is_any_of` sur son champ ; les groupes vides ne produisent rien ; les
 * filtres existants hors champs gérés (texte, nombre, date, FilterBar…) sont
 * conservés intacts — les deux UI peuvent donc coexister sur le même état.
 */
export function menuValueToFilters(groups: FilterMenuGroup[], value: FilterMenuValue, filters: Filter[]): Filter[] {
  const managed = new Set(groups.map((g) => g.id));
  const kept = filters.filter((f) => !managed.has(f.field));
  const next: Filter[] = [...kept];
  for (const g of groups) {
    const values = value[g.id]?.filter(Boolean) ?? [];
    if (!values.length) continue;
    const existing = filters.find((f) => f.field === g.id);
    next.push({ id: existing?.id ?? uid(), field: g.id, operator: 'is_any_of', values });
  }
  return next;
}

export interface UseFilterMenuResult {
  groups: FilterMenuGroup[];
  value: FilterMenuValue;
  onChange: (value: FilterMenuValue) => void;
}

/**
 * Hook de confort, pendant de `useFilterSchema` pour la vue compartiments :
 *
 *   const [filters, setFilters] = useState<Filter[]>([]);
 *   const menu = useFilterMenu(schema, filters, setFilters);
 *   <FilterMenu groups={menu.groups} value={menu.value} onChange={menu.onChange} />
 *   const matches = createFilterPredicate(filters, schema, getValue);
 */
export function useFilterMenu(
  schema: FilterSchema,
  filters: Filter[],
  onFiltersChange: (next: Filter[]) => void,
): UseFilterMenuResult {
  const groups = React.useMemo(() => buildFilterMenuGroups(schema, filters), [schema, filters]);
  const value = React.useMemo(() => filtersToMenuValue(groups, filters), [groups, filters]);
  const onChange = React.useCallback(
    (next: FilterMenuValue) => onFiltersChange(menuValueToFilters(groups, next, filters)),
    [groups, filters, onFiltersChange],
  );
  return { groups, value, onChange };
}

export default FilterMenu;
