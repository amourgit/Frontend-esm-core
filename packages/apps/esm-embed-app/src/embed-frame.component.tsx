import React, { useEffect, useRef } from 'react';
import { createEmbedHost } from '@egen-civitas/esm-embed-host';
import { effectiveGrants, effectiveIframe } from '@egen-civitas/esm-embed-protocol';
import { createCoreProviders, type CoreServices } from './lib/providers';
import type { EmbedConfig, EmbedEntry } from './lib/entries';
import { resolveIntent } from './lib/intents';
import { redirectToCoreNotFound } from './lib/not-found';

interface Props {
  entry: EmbedEntry;
  core: CoreServices;
  /** Intents approuvés par l'opérateur (page entière uniquement) : absents, `navigation.intent` n'est pas servie. */
  intents?: EmbedConfig['intents'];
  /** Vue d'extension : page de l'app affichée DANS un slot (sans navigation partagée avec l'URL du Core). */
  view?: { path: string; height?: number };
}

/** Monte l'hôte `esm-embed-host` d'une app embarquée (page ou vue d'extension) ; démonte proprement (iframe, abonnements, canal RPC). */
const EmbedFrame: React.FC<Props> = ({ entry, core, view, intents }) => {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current) return;
    const m = entry.manifest;
    const host = createEmbedHost({
      moduleName: entry.name,
      src: view ? new URL(view.path, m.url).href : m.url,
      // Grants effectifs = demandé (manifeste) ∩ approuvé (opérateur) : une seule implémentation, celle du protocole.
      grants: effectiveGrants(m.capabilities, entry.approved),
      // Droits d'iframe (sandbox/allow) : même règle, même implémentation (demande de l'app ∩ plafond de l'opérateur).
      iframe: effectiveIframe(m.iframe, entry.approved.iframe),
      providers: createCoreProviders(core, { config: entry.config, title: m.title }),
      navigation: view
        ? undefined
        : { route: m.route, mode: m.navigation.mode, sensitiveParams: m.navigation.sensitiveParams },
      // Contrat « page introuvable » : l'app signale, le Core affiche SA 404 (jamais celle de l'app). Une vue d'extension
      // (widget dans un slot) ne détourne pas la page hôte : l'appel y est sans effet.
      ...(view
        ? { minHeight: view.height ?? 48 }
        : { onNotFound: ({ path }: { path: string | null }) => redirectToCoreNotFound(m.route, path) }),
      // Langues gérées par l'app (`locales` du manifeste v2) : restreignent `locale.fallbackChain`.
      locales: m.locales,
      // Table des routes du Core : `navigation.exists` et `NOT_FOUND` sur `navigate` (absente : non servie).
      ...(core.routeExists ? { routeExists: core.routeExists.bind(core) } : {}),
      // SSO silencieux : le host charge `auth.silentSso` de l'app dans une iframe cachée puis recharge
      // l'app — une session Keycloak donne une session app sans UI (aucun jeton ne passe par le Core).
      ...(m.auth?.silentSso ? { silentSso: m.auth.silentSso } : {}),
      // Table d'intents de l'opérateur : `navigation.intent(slug, params)` → page de l'app fournisseuse (jamais choisie par l'appelante).
      ...(intents && !view
        ? { intents: (slug: string, params: Record<string, unknown>) => resolveIntent(intents, slug, params) }
        : {}),
      limits: entry.limits,
      title: view ? `${m.title}` : m.title,
    });
    host.mount(container.current);
    if (!view) {
      // Page entière : l'iframe occupe toute la hauteur de la zone. Le protocole ne connaît que
      // `navigation.resize(px)` ; pour une page, remplir est le comportement attendu (comme les apps internes).
      host.iframe.style.height = '100%';
    }
    return () => host.destroy();
  }, [entry, core, view, intents]);
  // `data-egen-fill` sur la racine : le shell donne alors height:100% au conteneur de page
  // ([data-region-id='page.principal'] > [data-element-id] > div:has(> [data-egen-fill])),
  // ce qui rend la hauteur résolvable jusqu'à l'iframe.
  // Absente pour les vues d'extension : le slot gère la hauteur via navigation.resize.
  return (
    <div
      ref={container}
      data-egen-fill={view ? undefined : ''}
      style={view ? { width: '100%' } : { width: '100%', height: '100%' }}
      data-testid="embed-frame-container"
    />
  );
};

export default EmbedFrame;
