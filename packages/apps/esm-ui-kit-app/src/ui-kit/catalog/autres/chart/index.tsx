import type React from 'react';
import { ChartContainer } from '@egen/ui-kit/src/components/autres/chart';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  chart — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'chart',
  description: 'À documenter.',
  component: ChartContainer as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<ChartContainer />',
  propsDoc: [],
};

export default entry;
