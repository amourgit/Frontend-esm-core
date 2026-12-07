/**
 * Stub de test pour `@egen-civitas/esm-framework/src/internal`.
 *
 * Le barrel `internal` du framework tire tout le framework (styleguide, CSS…) :
 * inutilisable sous vitest. Les tests n'ont besoin que des événements EGEN et du
 * suivi des rendus d'extensions — ré-exportés ici depuis leurs sources réelles.
 * (`vitest.config.ts` aliasse le specificateur vers ce fichier.)
 */
export { fireEgenEvent, subscribeEgenEvent, type EgenEventTypes } from '@egen-civitas/esm-data-api';
export { getPendingExtensionRenderCount, subscribePendingExtensionRenders } from '@egen-civitas/esm-extensions';
