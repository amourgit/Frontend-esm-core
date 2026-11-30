import type React from 'react';
import { ChartAreaAxes } from '@egen/ui-kit/components/autres/chart-area-axes';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart-area-axes — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'charts',
  name: 'chart-area-axes',
  description: 'À documenter.',
  component: ChartAreaAxes as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartAreaAxes />',
  propsDoc: [],
};

export default entry;
