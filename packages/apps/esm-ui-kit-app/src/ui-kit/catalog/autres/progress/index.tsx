import type React from 'react';
import { Progress } from '@egen/ui-kit/src/components/autres/progress';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  progress — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'progress',
  description: 'À documenter.',
  component: Progress as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<Progress />',
  propsDoc: [],
};

export default entry;
