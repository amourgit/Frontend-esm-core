import type React from 'react';
import { ContextMenu } from '@egen/ui-kit/src/components/autres/context-menu';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  context-menu — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'context-menu',
  description: 'À documenter.',
  component: ContextMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ContextMenu />',
  propsDoc: [],
};

export default entry;
