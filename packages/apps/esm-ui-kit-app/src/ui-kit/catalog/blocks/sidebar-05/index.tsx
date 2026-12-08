import type React from 'react';
import { Page } from '@egen/ui-kit/components/blocks/sidebar-05';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sidebar-05 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'blocks',
  name: 'sidebar-05',
  description: 'À documenter.',
  component: Page as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Page />',
  propsDoc: [],
};

export default entry;
