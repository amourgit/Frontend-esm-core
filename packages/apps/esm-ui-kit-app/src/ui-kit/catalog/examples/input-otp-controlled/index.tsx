import type React from 'react';
import { InputOTPControlled } from '@egen/ui-kit/components/examples/input-otp-controlled';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp-controlled — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-otp-controlled',
  description: 'À documenter.',
  component: InputOTPControlled as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTPControlled />',
  propsDoc: [],
};

export default entry;
