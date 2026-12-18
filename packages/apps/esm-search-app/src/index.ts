import { defineConfigSchema, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import SearchComponent from './search/search.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

const moduleName = '@egen/esm-search-app';

const options = {
  featureName: 'search',
  moduleName,
};

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

// Recherche : extension posée dans l'arbre de régions (`region-slot`) (masquée tant qu'on ne la place pas à l'écran).
export const search = getSyncLifecycle(SearchComponent, options);
