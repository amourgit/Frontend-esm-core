import type React from 'react';
import { InputOTPDemo } from '@egen/ui-kit/components/examples/input-otp-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-otp-demo',
  description: 'À documenter.',
  component: InputOTPDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTPDemo />',
  propsDoc: [],
};

export default entry;
