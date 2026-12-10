import type React from 'react';
import SignupPage from '../../../../demos/blocks/signup-05/page';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  signup-05 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'blocks',
  name: 'signup-05',
  description: 'À documenter.',
  component: SignupPage as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<SignupPage />',
  propsDoc: [],
};

export default entry;
