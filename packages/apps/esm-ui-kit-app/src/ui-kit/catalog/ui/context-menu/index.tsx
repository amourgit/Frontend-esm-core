import type React from 'react';
import { ContextMenu } from '@egen-civitas/ui-kit/components/ui/context-menu';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  context-menu — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'context-menu',
  description: 'À documenter.',
  component: ContextMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ContextMenu />',
  propsDoc: [],
};

export default entry;
