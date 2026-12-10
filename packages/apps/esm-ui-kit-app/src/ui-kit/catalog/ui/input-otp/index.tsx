import type React from 'react';
import { InputOTP } from '@egen-civitas/ui-kit/components/ui/input-otp';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  input-otp — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'input-otp',
  description: 'À documenter.',
  component: InputOTP as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<InputOTP />',
  propsDoc: [],
};

export default entry;
