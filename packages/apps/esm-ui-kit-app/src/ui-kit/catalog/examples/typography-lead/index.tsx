import type React from 'react';
import TypographyLead from '../../../../demos/examples/typography-lead';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  typography-lead — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'typography-lead',
  description: 'À documenter.',
  component: TypographyLead as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<TypographyLead />',
  propsDoc: [],
};

export default entry;
