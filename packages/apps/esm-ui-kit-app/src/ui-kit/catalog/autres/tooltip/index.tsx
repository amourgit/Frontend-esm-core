import type React from 'react';
import { Tooltip } from '@egen/ui-kit/src/components/autres/tooltip';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tooltip — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'tooltip',
  description: 'À documenter.',
  component: Tooltip as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Tooltip />',
  propsDoc: [],
};

export default entry;
