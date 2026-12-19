/** @module @category Distribution */
import React from 'react';
import {
  Region,
  RegionItem,
  RegionsProvider,
  getRegionSystem,
  useRegions,
  type RegionSettings,
} from '@egen-civitas/esm-regions';
import config from './component-regions.json';

interface ComponentRegions {
  region?: RegionSettings;
  item?: RegionSettings;
}

interface RegionsConfig {
  default: ComponentRegions;
  components: Record<string, ComponentRegions | undefined>;
}

const regionsConfig = config as RegionsConfig;

/** Réglages de région d'un composant distribué : son entrée, sinon `default`. Lus dans `component-regions.json`. */
export function componentRegions(name: string): Required<ComponentRegions> {
  const own = regionsConfig.components[name];
  const base = regionsConfig.default;
  return { region: own?.region ?? base.region ?? {}, item: own?.item ?? base.item ?? {} };
}

/** Props ajoutées à tout composant distribué dans un conteneur de région. */
export interface ContainedProps {
  /**
   * Identifiant stable de l'instance dans l'arbre de régions : il la rend configurable (déplacer, masquer, disposition…)
   * sans toucher à sa structure interne. Absent, le composant s'affiche tel quel, sans enveloppe.
   */
  regionId?: string;
  /** Réglages de départ de cette instance, par-dessus ceux de `component-regions.json`. */
  regionSettings?: RegionSettings;
}

/** `useRegions` lève hors fournisseur : un composant distribué doit rester utilisable partout. */
function useRegionsIfAny(): boolean {
  try {
    useRegions();
    return true;
  } catch {
    return false;
  }
}

/**
 * Distribue un composant du registre dans un conteneur de région. Le code du composant n'est pas touché : c'est la
 * distribution qui l'enveloppe, et seulement quand l'instance a un `regionId`. Sous un `RegionsProvider` (celui d'une
 * page, d'une carte…) elle s'y range ; sans fournisseur, elle monte le sien, léger (aucune extension), sur le système
 * partagé du shell : une app n'a rien à poser, et seules les instances qui demandent un conteneur en paient le coût.
 * L'enveloppe est une région (`<regionId>`) qui contient le composant comme élément (`<regionId>.contenu`), tous deux
 * réglés par `component-regions.json` (taille `auto` par défaut), jamais en dur ici.
 */
export function contained<P extends object>(
  name: string,
  Component: React.ComponentType<P>,
): React.ForwardRefExoticComponent<React.PropsWithoutRef<P & ContainedProps> & React.RefAttributes<unknown>> {
  const Contained = React.forwardRef<unknown, P & ContainedProps>(({ regionId, regionSettings, ...props }, ref) => {
    const inRegions = useRegionsIfAny();
    const inner = <Component {...({ ...props, ref } as unknown as P)} />;
    if (!regionId) return inner;
    const { region, item } = componentRegions(name);
    const enclosed = (
      <Region id={regionId} settings={{ ...region, ...regionSettings }}>
        <RegionItem id={`${regionId}.contenu`} label={name} settings={item}>
          {inner}
        </RegionItem>
      </Region>
    );
    return inRegions ? (
      enclosed
    ) : (
      <RegionsProvider system={getRegionSystem()} elementSlot={null}>
        {enclosed}
      </RegionsProvider>
    );
  });
  Contained.displayName = `Contained(${name})`;
  return Contained as never;
}
