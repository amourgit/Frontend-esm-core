import type React from 'react';
import { ChartBarLabel } from '../../../../demos/charts/chart-bar-label';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-label — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-label',
  description: 'À documenter.',
  component: ChartBarLabel as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarLabel />',
  propsDoc: [],
};

export default entry;
