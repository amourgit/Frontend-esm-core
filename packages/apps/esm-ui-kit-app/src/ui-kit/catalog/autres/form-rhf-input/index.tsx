import type React from 'react';
import { FormRhfInput } from '@egen/ui-kit/src/components/autres/form-rhf-input';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-rhf-input — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'form-rhf-input',
  description: 'À documenter.',
  component: FormRhfInput as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<FormRhfInput />',
  propsDoc: [],
};

export default entry;
