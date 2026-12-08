import type React from 'react';
import { ChartBarDefault } from '@egen/ui-kit/components/charts/chart-bar-default';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-default — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-default',
  description: 'À documenter.',
  component: ChartBarDefault as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarDefault />',
  propsDoc: [],
};

export default entry;
