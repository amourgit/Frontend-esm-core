import type React from 'react';
import { ChartRadarLinesOnly } from '../../../../demos/charts/chart-radar-lines-only';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-lines-only — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-lines-only',
  description: 'À documenter.',
  component: ChartRadarLinesOnly as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarLinesOnly />',
  propsDoc: [],
};

export default entry;
