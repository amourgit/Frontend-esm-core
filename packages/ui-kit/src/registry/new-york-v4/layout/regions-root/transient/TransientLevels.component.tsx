import { useTranslation } from 'react-i18next';
import React, { useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import type { AssignedExtension } from '@egen-civitas/esm-extensions';
import { RegionItem, useRegions } from '@egen-civitas/esm-regions';
import { ExtensionSlot } from '@egen-civitas/esm-react-utils';
import { TOPBAR_NAMESPACE, TOPBAR_PREFIX, TOPBAR_PRINCIPAL } from '../constants';
import { useShellUi } from '../shell-ui';
import {
  TOPBAR_TRANSIENT_SLOT,
  closeTopBarLevel,
  describeWindowError,
  removeTopBarLevel,
  setTransientDateRules,
  useTopBarTransientLevels,
  type TopBarTransientLevel,
} from './transient-store';
import {
  DEFAULT_TRANSIENT_DATE_RULES,
  isWindowFailure,
  resolveWindow,
  type TransientDateRules,
  type TransientWindowFailure,
} from './transient-time';

// =============================================================================
//  <TransientLevels> — niveaux éphémères, sous les niveaux numérotés (neutre)
//
//  Chaque niveau entre et sort avec une animation de hauteur + fondu (`grid-template-rows` 0fr ↔ 1fr) : la hauteur de
//  la TopBar varie en continu, et le shell (qui la mesure en direct) fait suivre le contenu des apps sans à-coup.
//  Respecte `prefers-reduced-motion`. L'échéance est surveillée ici : à l'heure dite, la sortie animée démarre.
//
//  Programmation : un niveau avec `startsAt` futur n'est PAS rendu (aucune hauteur) tant que l'heure n'est pas venue ;
//  un minuteur unique est armé sur le prochain début (et réévalué au retour d'onglet). Un niveau dont la fin est déjà
//  passée avant son affichage, ou annulé (`closing`) avant son début, est simplement retiré, sans animation parasite.
//  Les entrées invalides (date illisible, sans décalage alors qu'il est exigé, fin ≤ début) sont retirées avec un
//  avertissement console : ainsi une app qui écrit directement dans le store est soumise aux mêmes règles que `openTopBarLevel`.
// =============================================================================

/** Durée de l'animation (ms) : doit rester ≥ à `duration-500` ci-dessous. */
const LEAVE_MS = 520;
/** Plus long délai d'un setTimeout (≈ 24,8 jours) : au-delà, on réarme. */
const MAX_TIMEOUT = 2 ** 31 - 1;

/** Valeurs de départ de la région d'un niveau éphémère : une région comme les autres, tout se surcharge. */
const defaults = (name: string) => ({
  name,
  parent: TOPBAR_PRINCIPAL,
  layout: { mode: 'flex', direction: 'row', align: 'center' },
  size: { width: '100%' },
  appearance: { padding: '0 1.75rem' },
});

/**
 * Un niveau éphémère EST une région : créée à l'ouverture, retirée à l'expiration, avec son contenu rangé dedans.
 * `parent` le range dans une région existante au lieu d'en créer une.
 */
const TransientRegion: React.FC<{ level: TopBarTransientLevel; expiresAt: number | null; index: number }> = ({
  level,
  expiresAt,
  index,
}) => {
  const ui = useShellUi();
  const { system } = useRegions();
  const { t } = useTranslation(TOPBAR_NAMESPACE);
  const { id, closing } = level;
  const regionId = `${TOPBAR_PREFIX}transient.${id}`;

  useEffect(() => {
    if (expiresAt === null || closing) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      const left = expiresAt - Date.now();
      if (left <= 0) closeTopBarLevel(id);
      else timer = setTimeout(arm, Math.min(left, MAX_TIMEOUT));
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', arm);
    };
  }, [id, expiresAt, closing]);

  // La région sort avec l'animation du moteur, puis le niveau est oublié.
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => removeTopBarLevel(id), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [id, closing]);

  const settings = useMemo(() => {
    const base: Record<string, any> = defaults(t('transientAnnouncement', 'Announcement'));
    if (level.background) base.appearance.background = level.background;
    // Fusion par famille : un réglage du code complète les valeurs de départ sans les effacer.
    for (const [key, value] of Object.entries(level.settings ?? {})) {
      const plain = !!value && typeof value === 'object' && !Array.isArray(value) && key !== 'props';
      base[key] = plain ? { ...base[key], ...(value as object) } : value;
    }
    base.order = level.settings?.order ?? 1000 + index;
    return JSON.stringify(base);
  }, [level.background, level.settings, index, t]);
  useLayoutEffect(() => {
    if (closing || level.parent) return;
    // Rang -5 : au-dessus des déclarations du code, sous les apps, le déploiement et l'interface.
    return system.propose(`transient:${id}`, { regions: { [regionId]: JSON.parse(settings) } }, -5);
  }, [system, id, regionId, settings, closing, level.parent]);

  const select = useMemo(
    () => (extensions: AssignedExtension[]) => extensions.filter((e) => e.name === level.extension),
    [level.extension],
  );
  const state = useMemo(
    () => ({ ...ui, ...level.props, levelId: id, close: () => closeTopBarLevel(id) }),
    [ui, level.props, id],
  );
  if (closing) return null;

  return (
    <RegionItem
      id={`${TOPBAR_PREFIX}transient-content.${id}`}
      region={level.parent ?? regionId}
      label={level.extension}
      // La région du niveau est en `flex row` : sans largeur explicite, l'ancre
      // de l'élément se dimensionne sur son contenu (shrink-wrap) au lieu de
      // prendre toute la largeur du niveau.
      settings={{ size: { width: '100%' } }}
    >
      {/* Bloc pleine largeur : en `flex`, le div interne d'ExtensionSlot (largeur
          auto) shrink-wrap le contenu et le message ne prend pas la largeur du niveau. */}
      <div role="status" aria-live="polite" className="w-full">
        <ExtensionSlot name={TOPBAR_TRANSIENT_SLOT} state={state} select={select} className="w-full" />
      </div>
    </RegionItem>
  );
};

type Status = 'visible' | 'pending' | 'drop';
interface Planned {
  level: TopBarTransientLevel;
  status: Status;
  start: number;
  end: number | null;
  invalid?: TransientWindowFailure;
}

export const TransientLevels: React.FC<{ dateRules?: Partial<TransientDateRules> }> = ({ dateRules }) => {
  const levels = useTopBarTransientLevels();
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const shown = useRef(new Set<string>());

  const requireOffset = dateRules?.requireOffset ?? DEFAULT_TRANSIENT_DATE_RULES.requireOffset;
  const defaultOffset = dateRules?.defaultOffset ?? DEFAULT_TRANSIENT_DATE_RULES.defaultOffset;
  const rules = useMemo(() => ({ requireOffset, defaultOffset }), [requireOffset, defaultOffset]);
  // `openTopBarLevel` (appelé hors React) lit les mêmes règles que celles appliquées ici aux écritures directes.
  useEffect(() => setTransientDateRules(rules), [rules]);

  const now = Date.now();
  const plan: Planned[] = levels.map((level) => {
    const w = resolveWindow(level, rules);
    if (isWindowFailure(w)) return { level, status: 'drop', start: 0, end: null, invalid: w };
    const wasShown = shown.current.has(level.id);
    if (!wasShown && ((w.end !== null && w.end <= now) || level.closing))
      return { level, status: 'drop', start: w.start, end: w.end };
    return { level, status: w.start > now ? 'pending' : 'visible', start: w.start, end: w.end };
  });

  // Mémorise ce qui a été affiché, oublie ce qui n'existe plus ; retire les niveaux invalides ou périmés avant affichage.
  const planRef = useRef(plan);
  planRef.current = plan;
  const planKey = plan.map((p) => `${p.level.id}:${p.status}`).join('|');
  useEffect(() => {
    const ids = new Set(levels.map((l) => l.id));
    shown.current.forEach((id) => ids.has(id) || shown.current.delete(id));
    for (const p of planRef.current) {
      if (p.status === 'visible') shown.current.add(p.level.id);
      if (p.status === 'drop') {
        if (p.invalid) console.warn(describeWindowError(p.level.id, p.invalid));
        removeTopBarLevel(p.level.id);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  // Un seul minuteur, armé sur le prochain début programmé ; réévalué au retour d'onglet (les minuteurs y sont ralentis).
  const nextStart = plan.reduce<number | null>(
    (min, p) => (p.status === 'pending' && (min === null || p.start < min) ? p.start : min),
    null,
  );
  useEffect(() => {
    if (nextStart === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      const left = nextStart - Date.now();
      if (left <= 0) tick();
      else timer = setTimeout(arm, Math.min(left, MAX_TIMEOUT));
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', arm);
    };
  }, [nextStart]);

  const visible = plan.filter((p) => p.status === 'visible');
  return (
    <>
      {visible.map(({ level, end }, index) => (
        <TransientRegion key={level.id} level={level} expiresAt={end} index={index} />
      ))}
    </>
  );
};
