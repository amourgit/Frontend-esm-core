import type React from 'react';
import { ChartBarMultiple } from '@egen/ui-kit/components/autres/chart-bar-multiple';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-multiple — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-multiple',
  description: 'À documenter.',
  component: ChartBarMultiple as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarMultiple />',
  propsDoc: [],
};

export default entry;
