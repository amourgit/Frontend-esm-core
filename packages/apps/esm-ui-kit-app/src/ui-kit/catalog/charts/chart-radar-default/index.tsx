import type React from 'react';
import { ChartRadarDefault } from '../../../../demos/charts/chart-radar-default';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-default — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-default',
  description: 'À documenter.',
  component: ChartRadarDefault as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarDefault />',
  propsDoc: [],
};

export default entry;
