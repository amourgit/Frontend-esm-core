import type React from 'react';
import { FormRhfSwitch } from '@egen/ui-kit/components/examples/form-rhf-switch';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-switch — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-rhf-switch',
  description: 'À documenter.',
  component: FormRhfSwitch as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfSwitch />',
  propsDoc: [],
};

export default entry;
