import type React from 'react';
import { SonnerTypes } from '@egen/ui-kit/components/examples/sonner-types';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  sonner-types — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'sonner-types',
  description: 'À documenter.',
  component: SonnerTypes as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SonnerTypes />',
  propsDoc: [],
};

export default entry;
