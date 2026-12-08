import type React from 'react';
import { BugReportForm } from '@egen/ui-kit/components/examples/form-tanstack-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  form-tanstack-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'form-tanstack-demo',
  description: 'À documenter.',
  component: BugReportForm as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<BugReportForm />',
  propsDoc: [],
};

export default entry;
