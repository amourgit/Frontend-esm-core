import type React from 'react';
import { ChartRadarGridCircle } from '../../../../demos/charts/chart-radar-grid-circle';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-grid-circle — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-grid-circle',
  description: 'À documenter.',
  component: ChartRadarGridCircle as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarGridCircle />',
  propsDoc: [],
};

export default entry;
