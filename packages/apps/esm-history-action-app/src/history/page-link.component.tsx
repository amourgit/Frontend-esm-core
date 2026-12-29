import React from 'react';
import { ExternalLink } from 'lucide-react';
import { interpolateUrl, navigate } from '@egen-civitas/esm-framework';

// =============================================================================
//  PAGE LINK — lien vers la page d'origine d'une action
//
//  `url` est relative au SPA (`/rh/personnes`) : le clic navigue côté client
//  via le routeur du shell (`navigate` + `interpolateUrl`), et le `href`
//  reste une vraie URL pour l'accessibilité (ouverture dans un nouvel onglet).
//  Fonctionne aussi bien dans la page historique (BrowserRouter interne)
//  que dans le widget d'accès rapide (rendu hors de ce router).
// =============================================================================

interface PageLinkProps {
  /** URL relative SPA capturée sur l'action, ex. `/rh/personnes`. */
  url: string;
  className?: string;
  children?: React.ReactNode;
}

export function PageLink({ url, className, children }: PageLinkProps) {
  const href = interpolateUrl(`\${egenSpaBase}${url}`);
  return (
    <a
      href={href}
      className={className}
      title={url}
      onClick={(event) => {
        // Navigation SPA quand possible ; le href prend le relais sinon
        // (nouvel onglet, contexte sans routeur applicatif).
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
          event.preventDefault();
          navigate({ to: href });
        }
      }}
    >
      {children ?? url}
      <ExternalLink className="ml-1 inline h-3 w-3 align-[-1px] opacity-60" aria-hidden />
    </a>
  );
}
