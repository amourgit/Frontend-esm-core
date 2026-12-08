import type React from 'react';
import { InputOTPWithSeparator } from '@egen/ui-kit/components/examples/input-otp-separator';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp-separator — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-otp-separator',
  description: 'À documenter.',
  component: InputOTPWithSeparator as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTPWithSeparator />',
  propsDoc: [],
};

export default entry;
