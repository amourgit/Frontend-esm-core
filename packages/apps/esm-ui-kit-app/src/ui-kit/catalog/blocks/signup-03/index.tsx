import type React from 'react';
import { SignupPage } from '@egen/ui-kit/components/blocks/signup-03';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  signup-03 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'blocks',
  name: 'signup-03',
  description: 'À documenter.',
  component: SignupPage as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SignupPage />',
  propsDoc: [],
};

export default entry;
