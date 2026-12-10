import type React from 'react';
import { ChartLineStep } from '../../../../demos/charts/chart-line-step';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-line-step — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-line-step',
  description: 'À documenter.',
  component: ChartLineStep as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartLineStep />',
  propsDoc: [],
};

export default entry;
