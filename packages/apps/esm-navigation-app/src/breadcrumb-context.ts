import { useStore } from '@egen-civitas/esm-framework';
import { useLocation } from 'react-router-dom';
import { EMPTY_BREADCRUMB_CONTEXT, getBreadcrumbContextStore, type BreadcrumbContextState } from '@egen-civitas/core-contracts';

export { EMPTY_BREADCRUMB_CONTEXT, type BreadcrumbContextState };

const normalize = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

/** Contexte publié pour la page affichée ; vide s'il vient d'une autre page. */
export function selectBreadcrumbContext(state: BreadcrumbContextState, pathname: string): BreadcrumbContextState {
  return state.pathname !== null && normalize(state.pathname) === normalize(pathname) ? state : EMPTY_BREADCRUMB_CONTEXT;
}

export function useBreadcrumbContext(): BreadcrumbContextState {
  const { pathname } = useLocation();
  const state = useStore(getBreadcrumbContextStore());
  return selectBreadcrumbContext(state, pathname);
}
