import type React from 'react';
import { NavigationMenu } from '@egen/ui-kit/src/components/autres/navigation-menu';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  navigation-menu — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  name: 'navigation-menu',
  description: 'À documenter.',
  component: NavigationMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<NavigationMenu />',
  propsDoc: [],
};

export default entry;
