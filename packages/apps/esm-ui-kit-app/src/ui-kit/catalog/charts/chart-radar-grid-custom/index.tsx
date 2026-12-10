import type React from 'react';
import { ChartRadarGridCustom } from '../../../../demos/charts/chart-radar-grid-custom';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-grid-custom — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-grid-custom',
  description: 'À documenter.',
  component: ChartRadarGridCustom as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarGridCustom />',
  propsDoc: [],
};

export default entry;
