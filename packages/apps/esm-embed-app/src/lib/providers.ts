import type { ExtensionInfo, HostProviders, NotificationShown, Unsub } from '@egen-civitas/esm-embed-host';
import type { EnvironmentInfo } from '@egen-civitas/esm-embed-protocol';

export type { ExtensionInfo };

/**
 * Services dont LE CORE EST LA SOURCE, injectés (testables sans le Shell) ; l'implémentation réelle est dans `core-services.ts`.
 * Règle d'or (docs/integration-apps/17 §2) : ni identité/session, ni droits, ni thème, ni appels API relayés : l'app embarquée
 * les obtient auprès de leurs sources (Keycloak, backends, service de thèmes).
 */
export interface CoreServices {
  getLocale(): string;
  subscribeLocale?(cb: (locale: string) => void): Unsub;
  getTenantId(): string | undefined;
  isFeatureEnabled(name: string): boolean;
  /**
   * Affiche le toast. `action.onClick` est appelé au clic du bouton (le Core y publie le sujet demandé, jamais de code de l'app).
   * Retourner `closed`/`dismiss` (quand le composant de toast sait les fournir) permet à l'app de suivre et fermer son toast ;
   * sinon l'hôte estime la fermeture au délai.
   */
  notify(n: {
    kind: 'info' | 'success' | 'warning' | 'error';
    title: string;
    subtitle?: string;
    timeoutMs?: number;
    action?: { label: string; onClick(): void };
  }): void | Pick<NotificationShown, 'closed' | 'dismiss'>;
  /** Dialogue de confirmation du Core (le Core garde la maîtrise de l'interface). */
  confirm(d: { title: string; message: string; danger?: boolean }): Promise<boolean>;
  /** Information à acquitter (un seul bouton). Absente : `dialogs.alert` n'est pas servie. */
  alert?(d: { title: string; message: string }): Promise<void>;
  /** Change la langue du Core (le Core reste la source : session, rechargement). Absente : `locale.set` n'est pas servie. */
  setLocale?(tag: string): Promise<void>;
  /** Environnement du Shell pour `config.environment()` (clés fermées). Absent : non servi. */
  getEnvironment?(): EnvironmentInfo;
  /** Une page du Core répond-elle à ce chemin (relatif à la base du Shell) ? Absent : `navigation.exists` n'est pas servie. */
  routeExists?(path: string): boolean;
  log(
    level: 'debug' | 'info' | 'warn' | 'error',
    message: string,
    ctx: Record<string, unknown> | undefined,
    from: string,
  ): void;
  /** Extensions attachées à un slot (déjà filtrées par privilèges et drapeaux côté Core). */
  listExtensions(slot: string): ExtensionInfo[];
  subscribeExtensions(slot: string, cb: () => void): Unsub;
}

/** Nom de l'événement DOM qui porte le bus : le Core et les apps internes peuvent y publier/écouter sans dépendre de ce paquet. */
export const EGEN_EVENT = 'egen:event';

export interface EventDetail {
  topic: string;
  payload?: unknown;
  /** Module émetteur ; absent pour le Core lui-même (`meta.source` vaut alors `shell`). */
  from?: string;
  /** Identifiant, date, version de schéma, corrélation et destinataire : posés par ce pont pour les apps, optionnels pour le Core. */
  id?: string;
  ts?: number;
  v?: number;
  correlationId?: string;
  /** Module destinataire (ou `shell`) ; absent : tous les abonnés. */
  to?: string;
}

let eventSeq = 0;
const newEventId = (): string => {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return c?.randomUUID ? c.randomUUID() : `evt-${Date.now().toString(36)}-${(++eventSeq).toString(36)}`;
};

/**
 * Bus d'événements : un `CustomEvent` `egen:event` sur `window` (`detail: { topic, payload, from?, id?, ts?, v?, correlationId?, to? }`).
 * Contrat ouvert : `window.dispatchEvent(new CustomEvent('egen:event', { detail: { topic: 'core.x', payload } }))`.
 * Les droits (publier sous `app.<route>.*`, écouter `core.*`…) sont appliqués par l'hôte selon les grants ; un abonné reçoit aussi ses propres publications.
 * `meta.source` est posé ICI depuis la connexion approuvée (`ctx.moduleName`) : jamais depuis le message de l'app. Le ciblage `to`
 * est appliqué par l'hôte à la livraison.
 */
export function createEventBridge(win: Window = window): NonNullable<HostProviders['events']> {
  return {
    publish(topic, payload, ctx, options?: { to?: string; correlationId?: string; v?: number }) {
      const detail: EventDetail = { topic, payload, from: ctx.moduleName, id: newEventId(), ts: Date.now(), ...options };
      win.dispatchEvent(new CustomEvent<EventDetail>(EGEN_EVENT, { detail }));
    },
    subscribe(topic, cb) {
      const listener = (e: Event) => {
        const d = (e as CustomEvent<EventDetail>).detail;
        if (!d || d.topic !== topic) return;
        const meta = {
          id: d.id ?? newEventId(),
          source: d.from ?? 'shell',
          ts: d.ts ?? Date.now(),
          ...(d.v !== undefined ? { v: d.v } : {}),
          ...(d.correlationId !== undefined ? { correlationId: d.correlationId } : {}),
          ...(d.to !== undefined ? { to: d.to } : {}),
        };
        (cb as (payload: unknown, meta?: object) => void)(d.payload, meta);
      };
      win.addEventListener(EGEN_EVENT, listener);
      return () => win.removeEventListener(EGEN_EVENT, listener);
    },
  };
}

/** Publie le sujet du bouton d'un toast, attribué à l'app qui a affiché le toast. */
function publishAction(win: Window, topic: string, from: string): void {
  const detail: EventDetail = { topic, from, id: newEventId(), ts: Date.now() };
  win.dispatchEvent(new CustomEvent<EventDetail>(EGEN_EVENT, { detail }));
}

/** Fenêtre de dédoublonnage des toasts d'une même app portant le même `id` (ms). */
export const TOAST_DEDUPE_MS = 5000;
const recentToasts = new Map<string, number>();

/** `true` si ce toast (app + id) est nouveau ; mémorise sa date. Les toasts sans `id` ne sont jamais dédoublonnés. */
function isFreshToast(moduleName: string, id: string | undefined, now: number = Date.now()): boolean {
  if (!id) return true;
  for (const [k, t] of recentToasts) if (now - t >= TOAST_DEDUPE_MS) recentToasts.delete(k);
  const key = `${moduleName}:${id}`;
  if (recentToasts.has(key)) return false;
  recentToasts.set(key, now);
  return true;
}

/** Vide la mémoire de dédoublonnage (tests). */
export function resetToastDedupe(): void {
  recentToasts.clear();
}

/**
 * Les 11 capacités du SDK sont servies : langue, tenant, drapeaux, événements, notifications, dialogues, configuration publique
 * de l'app, extensions (découverte), télémétrie, navigation et cycle de vie (ces deux dernières par l'hôte).
 */
export function createCoreProviders(
  core: CoreServices,
  entry: { config?: Record<string, unknown>; title?: string } = {},
  win: Window = window,
): HostProviders {
  return {
    locale: {
      get: () => core.getLocale(),
      subscribe: core.subscribeLocale ? (cb) => core.subscribeLocale!(cb) : undefined,
      ...(core.setLocale ? { set: (tag: string) => core.setLocale!(tag) } : {}),
    },
    tenant: { get: () => ({ id: core.getTenantId() ?? null }) },
    config: { get: () => entry.config ?? {} },
    ...(core.getEnvironment ? { environment: () => core.getEnvironment!() } : {}),
    flags: { isEnabled: (name) => core.isFeatureEnabled(name) },
    events: createEventBridge(win),
    // Le Core est l'afficheur : toast attribué à son app d'origine (anti-usurpation : une iframe ne peut pas se faire passer pour le Core)
    // et dédoublonné par `id`. `false` = non affiché (doublon) : l'app en est informée.
    notifications: {
      // Le booléen retourné est lu par l'hôte (`{ displayed }`) : `true` affiché, `false` doublon.
      show: (n, ctx) => {
        if (!isFreshToast(ctx.moduleName, n.id)) return false;
        const { id: _id, action, ...toast } = n;
        const source = entry.title?.trim();
        const shown = core.notify({
          ...toast,
          subtitle: source ? (toast.subtitle ? `${source} · ${toast.subtitle}` : source) : toast.subtitle,
          // Le bouton publie le sujet sur le bus : jamais de code exécuté. `meta.source` reste l'app d'origine (aucune usurpation de « shell »).
          ...(action ? { action: { label: action.label, onClick: () => publishAction(win, action.topic, ctx.moduleName) } } : {}),
        });
        // Sans suivi fourni par le Core : `true` (affiché), comme avant ; sinon `closed`/`dismiss` sont transmis à l'hôte.
        return shown ? { displayed: true, ...shown } : true;
      },
    },
    dialogs: {
      confirm: (d) => core.confirm(d),
      ...(core.alert ? { alert: (d: { title: string; message: string }) => core.alert!(d) } : {}),
    },
    extensions: {
      list: (slot) => core.listExtensions(slot),
      subscribe: (slot, cb) => core.subscribeExtensions(slot, () => cb(core.listExtensions(slot))),
    },
    telemetry: {
      log: (level, message, ctx, from) => core.log(level, message, ctx, from.moduleName),
      metric: () => undefined,
    },
  };
}
