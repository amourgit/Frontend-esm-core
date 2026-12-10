import type React from 'react';
import { ChartBarHorizontal } from '../../../../demos/charts/chart-bar-horizontal';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-horizontal — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-horizontal',
  description: 'À documenter.',
  component: ChartBarHorizontal as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarHorizontal />',
  propsDoc: [],
};

export default entry;
