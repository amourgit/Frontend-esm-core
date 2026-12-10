import type React from 'react';
import { ChartBarStacked } from '../../../../demos/charts/chart-bar-stacked';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-stacked — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-stacked',
  description: 'À documenter.',
  component: ChartBarStacked as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarStacked />',
  propsDoc: [],
};

export default entry;
