import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TooltipProvider } from '@egen-civitas/ui-kit/components/ui/tooltip';
import { displayGroupOf } from './groups';
import { uiKitComponents } from './registry';

// =============================================================================
//  audit — chaque entrée de la vitrine doit pouvoir être rendue seule
//
//  Le ComponentCard monte `entry.component` avec `entry.defaultProps` dans la
//  page. Une entrée dont le composant exige un contexte parent (Panel hors de
//  PanelGroup, Tooltip hors de Provider…) ou des globals navigateur fait
//  planter toute la page : ce test les détecte avant.
// =============================================================================

describe('audit — rendu isolé des entrées', () => {
  it('chaque entrée se rend sans erreur', () => {
    const failures: string[] = [];
    for (const entry of uiKitComponents) {
      const label = `${displayGroupOf(entry)}/${entry.name}`;
      try {
        // L'app monte un TooltipProvider global (root.component) : les exemples
        // registry shadcn s'appuient dessus, comme dans la démo officielle.
        const { unmount } = render(
          <TooltipProvider>
            {React.createElement(
              entry.component as React.ComponentType<Record<string, unknown>>,
              entry.defaultProps ?? {},
            )}
          </TooltipProvider>,
        );
        unmount();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`${label} → ${message}`);
      }
    }
    expect(failures).toEqual([]);
    // ~400 rendus isolés : bien au-delà du timeout vitest par défaut (5 s).
  }, 30_000);
});
