import type React from 'react';
import { ChartRadarGridFill } from '../../../../demos/charts/chart-radar-grid-fill';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-grid-fill — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-grid-fill',
  description: 'À documenter.',
  component: ChartRadarGridFill as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarGridFill />',
  propsDoc: [],
};

export default entry;
