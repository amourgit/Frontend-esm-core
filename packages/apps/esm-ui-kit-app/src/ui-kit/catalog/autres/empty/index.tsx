import type React from 'react';
import { Empty } from '@egen/ui-kit/components/autres/empty';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  empty — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'empty',
  description: 'À documenter.',
  component: Empty as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Empty />',
  propsDoc: [],
};

export default entry;
