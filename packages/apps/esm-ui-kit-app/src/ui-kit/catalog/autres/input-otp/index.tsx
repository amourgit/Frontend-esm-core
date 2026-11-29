import type React from 'react';
import { InputOTP } from '@egen/ui-kit/src/components/autres/input-otp';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'input-otp',
  description: 'À documenter.',
  component: InputOTP as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTP />',
  propsDoc: [],
};

export default entry;
