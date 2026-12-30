import type React from 'react';
import { GlassFolder, type FolderFile } from '@egen/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  glass-folder — entrée vitrine (catalog). Données de démo.
//  Le composant se suffit : pas de CSS externe, pas d'images. Les œuvres
//  (aurora, ember, glacier…) sont générées par un moteur canvas interne.
// =============================================================================

const PROJET_FILES: FolderFile[] = [
  { name: 'Contrat.pdf', meta: 'PDF · 1,2 Mo' },
  { name: 'Avenant', meta: 'DOCX · 84 Ko' },
  { name: 'Attestation', meta: 'PNG', art: 'glacier' },
  { name: 'Bulletin', meta: 'XLSX · 210 Ko', image: undefined },
];

const TEAM_FILES: FolderFile[] = [
  { name: 'Agenda.png', meta: 'PNG · 2,4 Mo', art: 'dusk' },
  { name: 'Notes.md', meta: 'MD · 12 Ko' },
  { name: 'Feuille de route', meta: 'PDF · 640 Ko' },
];

const ARCHIVE_FILES: FolderFile[] = [
  { name: '2023', meta: '12 éléments', href: '#' },
  { name: '2022', meta: '8 éléments', href: '#' },
  { name: '2021', meta: '15 éléments', href: '#' },
];

const FRENCH_LABELS = {
  openFolder: 'Ouvrir le dossier',
  closeFolder: 'Fermer le dossier',
  openVerb: 'Ouvrir',
  closeVerb: 'Fermer',
  addFile: 'Ajouter un fichier à {label}',
  moreOptions: 'Plus d’options pour {label}',
  menuAria: 'Options de {label}',
  contents: 'Contenu de {label}',
  untitled: 'Sans titre {n}',
  justNow: 'À l’instant',
  item: 'élément',
  items: 'éléments',
};

const FRENCH_FILES: FolderFile[] = [
  { name: 'Contrat.pdf', meta: 'PDF · 1,2 Mo' },
  { name: 'Bulletin salaire', meta: 'PDF · 96 Ko', art: 'verdant' },
  { name: 'Attestation', meta: 'PNG · 412 Ko', art: 'glacier' },
  { name: 'Congés', meta: 'XLSX · 38 Ko' },
  { name: 'Notes d’équipe', meta: 'MD · 9 Ko' },
];

const PROPS = {
  label: 'Dossier RH',
  meta: '4 éléments',
  files: FRENCH_FILES,
  width: 300,
  tone: 'light' as const,
  labels: FRENCH_LABELS,
  onFileSelect: (file: FolderFile) => window.alert(`Ouverture de ${file.name}`),
};

const entry: UiKitComponentEntry = {
  name: 'glass-folder',
  description:
    'Dossier « objet » en verre dépoli (@egen/ui-kit) : façade qui s’ouvre en éventail, fichiers réels, œuvres générées, menu ···, localisable. Peut contenir dossiers et fichiers — base du gestionnaire de fichiers.',
  component: GlassFolder as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: PROPS,
  variants: [
    { name: 'light / aurora', props: { ...PROPS, tone: 'light', art: 'aurora' } },
    { name: 'dark / ember', props: { ...PROPS, tone: 'dark', art: 'ember' } },
    { name: 'light / glacier', props: { ...PROPS, tone: 'light', art: 'glacier', label: 'Archives' } },
    { name: 'dark / none', props: { ...PROPS, tone: 'dark', art: 'none', label: 'Vide' } },
    { name: 'action more', props: { ...PROPS, action: 'more', labelPlacement: 'top-left' } },
    {
      name: 'sous-dossiers (href)',
      props: {
        ...PROPS,
        label: 'Projet',
        files: PROJET_FILES,
        labels: undefined,
        onFileSelect: undefined,
      },
    },
    {
      name: 'rangée échelonnée',
      props: { ...PROPS, appearDelay: 300, label: 'Équipe' },
    },
  ],
  usage: `import { GlassFolder } from '@egen/ui-kit';

<GlassFolder
  label="Dossier RH"
  files={files}
  art="aurora"
  tone="light"
  width={300}
  labels={{ items: 'éléments', openVerb: 'Ouvrir', ... }}
  onFileSelect={(file) => open(file)}
/>

// Un « fichier » peut être un sous-dossier : FolderFile.href ou onFileSelect.
// action="more" ajoute un menu ··· (Open/Close + items personnalisés).`,
  propsDoc: [
    { name: 'label / meta', type: 'string', description: 'Titre de la façade ; meta défaut = compteur animé' },
    { name: 'tone', type: "'light' | 'dark'", defaultValue: 'light' },
    {
      name: 'art',
      type: "ArtPreset | ArtRecipe | 'none'",
      defaultValue: 'aurora',
      description: 'aurora, ember, dusk, glacier, verdant, recette custom ou none',
    },
    { name: 'image', type: 'string', description: 'Image propre pour le panneau arrière (remplace l’œuvre générée)' },
    { name: 'seed', type: 'number', defaultValue: '3', description: 'Variante de la même recette' },
    { name: 'files', type: 'FolderFile[]', description: 'name, meta?, art?, image?, href? — dossiers et fichiers' },
    { name: 'action', type: "'add' | 'more' | 'none'", defaultValue: 'add', description: 'Clé +, menu ··· ou masquée' },
    {
      name: 'onAdd / onFilesChange / onFileSelect / onOpenChange',
      type: 'callbacks',
      description: 'Ajout, mutations, sélection, ouverture contrôlée',
    },
    { name: 'menu', type: 'FolderMenuItem[]', description: 'Items du menu ··· (label, onSelect?, danger?)' },
    {
      name: 'open / defaultOpen / labelPlacement',
      type: 'contrôle',
      description: 'Ouverture contrôlée ; position du libellé',
    },
    {
      name: 'width / appear / appearDelay',
      type: 'number | boolean',
      defaultValue: '340 / true / 0',
      description: 'Échelle globale ; assemblage à l’apparition, décalé',
    },
    {
      name: 'labels',
      type: 'GlassFolderLabels',
      description: 'Tous les textes localisables ({label}, {count}, {unit}, {n}, {action}, {verb})',
    },
  ],
};

export default entry;
