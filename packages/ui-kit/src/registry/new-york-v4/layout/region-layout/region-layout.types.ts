/** @category RegionLayout */
import type React from 'react';
import type { RegionSettings } from '@egen-civitas/esm-regions';

/** Réglages de départ d'une région : ceux du moteur, avec ses surcharges par écran (`responsive`). */
export type RegionLayoutSettings = RegionSettings & {
  order?: number;
  responsive?: Record<string, RegionSettings & { order?: number }>;
};

/** Comment la page défile : d'un seul tenant (`page`) ou colonne par colonne dans une hauteur bornée (`columns`). */
export type RegionLayoutScroll = 'page' | 'columns';

/** Description d'une structure. En ajouter une nouvelle ne demande que cet objet. */
export interface RegionStructure<Zone extends string> {
  /** Réglages de la région racine. */
  root: (scroll: RegionLayoutScroll) => RegionLayoutSettings;
  /** Zones dans leur ordre d'affichage. `segment` suffixe l'identifiant de la région : `<id>.<segment>`. */
  zones: Record<Zone, { segment: string; settings: (scroll: RegionLayoutScroll) => RegionLayoutSettings }>;
}

export interface RegionLayoutProps<Zone extends string> {
  /** Identifiant de la mise en page, unique par page (ex. `rh.presence`). Préfixe toutes ses régions. */
  id: string;
  /** Contenu posé par la page elle-même dans chaque zone. */
  content?: Partial<Record<Zone, React.ReactNode>>;
  /** Surcharges des réglages de la structure, fusionnées en profondeur. */
  settings?: Partial<Record<Zone | 'root', RegionLayoutSettings>>;
  scroll?: RegionLayoutScroll;
  /** État transmis aux extensions que d'autres apps montent dans cette page. */
  state?: Record<string, unknown>;
}
