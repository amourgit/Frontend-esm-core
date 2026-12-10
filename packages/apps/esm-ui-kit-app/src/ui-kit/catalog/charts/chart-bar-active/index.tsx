import type React from 'react';
import { ChartBarActive } from '../../../../demos/charts/chart-bar-active';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-active — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-active',
  description: 'À documenter.',
  component: ChartBarActive as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarActive />',
  propsDoc: [],
};

export default entry;
