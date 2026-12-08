import type React from 'react';
import { NativeSelectInvalid } from '@egen/ui-kit/components/examples/native-select-invalid';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  native-select-invalid — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'native-select-invalid',
  description: 'À documenter.',
  component: NativeSelectInvalid as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NativeSelectInvalid />',
  propsDoc: [],
};

export default entry;
