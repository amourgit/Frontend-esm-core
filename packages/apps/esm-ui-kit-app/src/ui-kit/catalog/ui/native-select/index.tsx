import type React from 'react';
import { NativeSelect } from '@egen-civitas/ui-kit/components/ui/native-select';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  native-select — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'native-select',
  description: 'À documenter.',
  component: NativeSelect as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NativeSelect />',
  propsDoc: [],
};

export default entry;
