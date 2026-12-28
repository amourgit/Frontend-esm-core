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
  /** Conteneurs intermédiaires (ex. la rangée des colonnes). */
  groups?: Record<string, RegionStructureNode>;
  /** Zones dans leur ordre d'affichage ; `group` range la zone dans un conteneur. */
  zones: Record<Zone, RegionStructureNode & { group?: string }>;
}

export interface RegionStructureNode {
  /** Suffixe l'identifiant de la région : `<id>.<segment>`. */
  segment: string;
  settings: (scroll: RegionLayoutScroll) => RegionLayoutSettings;
}

/** Bloc nommé d'une zone : déplaçable, masquable et réordonnable un à un dans l'éditeur de dispositions. */
export interface RegionLayoutSection {
  /** Stable et unique dans la zone : sert d'identifiant à l'élément. */
  key: string;
  name: string;
  content: React.ReactNode;
}

export interface RegionLayoutProps<Zone extends string> {
  /** Identifiant de la mise en page, unique par page (ex. `rh.presence`). Préfixe toutes ses régions. */
  id: string;
  /** Contenu d'un seul tenant de chaque zone. */
  content?: Partial<Record<Zone, React.ReactNode>>;
  /** Contenu découpé en blocs nommés, à la suite de `content`. */
  sections?: Partial<Record<Zone, RegionLayoutSection[]>>;
  /** Surcharges par zone, conteneur ou `root`, fusionnées en profondeur avec la structure. */
  settings?: Record<string, RegionLayoutSettings | undefined>;
  scroll?: RegionLayoutScroll;
  /** Décor posé derrière toute la mise en page (filigrane, fond). */
  backdrop?: React.ReactNode;
  /** État transmis aux extensions que d'autres apps montent dans cette page. */
  state?: Record<string, unknown>;
}
