import type React from 'react';
import { FormFormischComplex } from '@egen/ui-kit/components/examples/form-formisch-complex';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-formisch-complex — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-formisch-complex',
  description: 'À documenter.',
  component: FormFormischComplex as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormFormischComplex />',
  propsDoc: [],
};

export default entry;
