import type React from 'react';
import { NativeSelectDemo } from '@egen/ui-kit/components/examples/native-select-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  native-select-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'native-select-demo',
  description: 'À documenter.',
  component: NativeSelectDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NativeSelectDemo />',
  propsDoc: [],
};

export default entry;
