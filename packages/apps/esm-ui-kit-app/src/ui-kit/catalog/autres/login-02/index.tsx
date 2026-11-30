import type React from 'react';
import { LoginPage } from '@egen/ui-kit/components/autres/login-02';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  login-02 — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Le composant vit dans @egen/ui-kit ; ici : données de démo + documentation.
// =============================================================================

const entry: UiKitComponentEntry = {
  group: 'blocks',
  name: 'login-02',
  description: 'À documenter.',
  component: LoginPage as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<LoginPage />',
  propsDoc: [],
};

export default entry;
