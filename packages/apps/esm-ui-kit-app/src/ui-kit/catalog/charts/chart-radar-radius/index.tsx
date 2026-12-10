import type React from 'react';
import { ChartRadarRadius } from '../../../../demos/charts/chart-radar-radius';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-radar-radius — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-radar-radius',
  description: 'À documenter.',
  component: ChartRadarRadius as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartRadarRadius />',
  propsDoc: [],
};

export default entry;
