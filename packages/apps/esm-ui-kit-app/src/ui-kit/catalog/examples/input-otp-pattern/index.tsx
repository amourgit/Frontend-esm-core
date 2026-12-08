import type React from 'react';
import { InputOTPPattern } from '@egen/ui-kit/components/examples/input-otp-pattern';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp-pattern — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'input-otp-pattern',
  description: 'À documenter.',
  component: InputOTPPattern as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTPPattern />',
  propsDoc: [],
};

export default entry;
