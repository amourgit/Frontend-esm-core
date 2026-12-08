import type React from 'react';
import { TabsDemo } from '@egen/ui-kit/components/examples/tabs-demo';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tabs-demo — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'examples',
  name: 'tabs-demo',
  description:
    'Exemple shadcn : deux onglets (Account / Password) dans des cartes, sur la base « Liquid Waterline ». La fiche `tabs` détaille toutes les variantes et props.',
  component: TabsDemo as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: `import { TabsDemo } from '@egen/ui-kit/components/examples/tabs-demo';

<TabsDemo />`,
  propsDoc: [],
};

export default entry;
