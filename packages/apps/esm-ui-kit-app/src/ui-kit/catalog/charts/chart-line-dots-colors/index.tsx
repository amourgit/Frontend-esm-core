import type React from 'react';
import { ChartLineDotsColors } from '../../../../demos/charts/chart-line-dots-colors';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-dots-colors — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-dots-colors',
  description: 'À documenter.',
  component: ChartLineDotsColors as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineDotsColors />',
  propsDoc: [],
};

export default entry;
