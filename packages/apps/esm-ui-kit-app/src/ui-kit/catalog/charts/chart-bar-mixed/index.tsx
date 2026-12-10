import type React from 'react';
import { ChartBarMixed } from '../../../../demos/charts/chart-bar-mixed';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-bar-mixed — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-bar-mixed',
  description: 'À documenter.',
  component: ChartBarMixed as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartBarMixed />',
  propsDoc: [],
};

export default entry;
