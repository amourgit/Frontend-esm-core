import type React from 'react';
import { ChartRadarGridNone } from '../../../../demos/charts/chart-radar-grid-none';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-grid-none — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-grid-none',
  description: 'À documenter.',
  component: ChartRadarGridNone as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarGridNone />',
  propsDoc: [],
};

export default entry;
