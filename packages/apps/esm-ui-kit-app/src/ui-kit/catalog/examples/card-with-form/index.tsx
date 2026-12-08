import type React from 'react';
import { CardWithForm } from '@egen/ui-kit/components/examples/card-with-form';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  card-with-form — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'card-with-form',
  description: 'À documenter.',
  component: CardWithForm as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<CardWithForm />',
  propsDoc: [],
};

export default entry;
