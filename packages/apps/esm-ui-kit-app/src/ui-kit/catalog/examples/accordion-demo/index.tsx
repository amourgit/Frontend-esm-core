import type React from 'react';
import AccordionDemo from '../../../../demos/examples/accordion-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  accordion-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen-civitas/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'accordion-demo',
  description: 'À documenter.',
  component: AccordionDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<AccordionDemo />',
  propsDoc: [],
};

export default entry;
