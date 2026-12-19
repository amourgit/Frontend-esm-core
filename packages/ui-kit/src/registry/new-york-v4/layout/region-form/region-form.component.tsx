/** @module @category Layout */
import React from 'react';
import { Region, RegionItem, type RegionSettings } from '@egen-civitas/esm-regions';

const COLUMN = { mode: 'flex', direction: 'column' } as const;

export interface RegionFormField {
  /** Identifiant stable et unique dans l'application (ex. `profil.nom`) : c'est lui que l'interface déplace ou masque. */
  id: string;
  content: React.ReactNode;
}

export interface RegionFormSection {
  /** Unique dans le formulaire ; la région de la section est `<formulaire>.<id>`. */
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  fields: readonly RegionFormField[];
}

export interface RegionFormAction {
  id: string;
  /** Un bouton d'envoi doit porter `form={formId}` : il reste lié au formulaire où qu'il soit rangé. */
  content: React.ReactNode | ((formId: string) => React.ReactNode);
}

export interface RegionFormProps {
  /** Préfixe de toutes les régions du formulaire. Unique dans l'application. */
  id: string;
  title?: React.ReactNode;
  sections: readonly RegionFormSection[];
  actions?: readonly RegionFormAction[];
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
  /** Réglages de départ du cadre (fusionnés par-dessus ceux du formulaire). */
  settings?: RegionSettings;
}

/**
 * Un formulaire dont chaque conteneur est une région en bloc : le formulaire garde ses sections, chaque section garde ses
 * champs, et la zone d'actions garde ses boutons. Tout se réordonne librement À L'INTÉRIEUR de son bloc (champs dans la
 * section, sections dans le formulaire), rien n'en sort : « Enregistrer » ne se retrouve jamais dans une autre section.
 *
 * À rendre sous un `<RegionCardsProvider>` ou, sinon, le formulaire n'a pas de fournisseur de régions.
 */
/**
 * Les enfants d'une région sont passés en UN seul tableau : un tableau issu d'un `.map()` mêlé à des enfants fixes n'était
 * pas aplati par les versions du moteur antérieures à 0.13.1 (il devenait un seul élément).
 */
const kids = (...nodes: Array<React.ReactNode | readonly React.ReactNode[]>): React.ReactNode[] =>
  nodes.flat().filter((node) => node !== null && node !== undefined && node !== false);

export const RegionForm: React.FC<RegionFormProps> = ({ id, title, sections, actions, onSubmit, settings }) => {
  const formId = `${id}.form`;
  return (
    <form id={formId} onSubmit={onSubmit} style={{ display: 'contents' }}>
      <Region
        id={id}
        settings={{
          layout: { ...COLUMN, gap: '1.5rem' },
          ...settings,
          rules: { ...settings?.rules, block: true },
        }}
      >
        {kids(
          title && (
            <RegionItem key="titre" id={`${id}.titre`} label="Titre">
              <h2 className="text-xl leading-none font-semibold">{title}</h2>
            </RegionItem>
          ),
          sections.map((section) => (
            <Region
              key={section.id}
              id={`${id}.${section.id}`}
              settings={{ layout: { ...COLUMN, gap: '0.75rem' }, rules: { block: true } }}
            >
              {kids(
                (section.title || section.description) && (
                  <RegionItem key="entete" id={`${id}.${section.id}.entete`} label={`Titre : ${section.id}`}>
                    <div className="flex flex-col gap-1">
                      {section.title && <h3 className="leading-none font-medium">{section.title}</h3>}
                      {section.description && <p className="text-muted-foreground text-sm">{section.description}</p>}
                    </div>
                  </RegionItem>
                ),
                section.fields.map((field) => (
                  <RegionItem key={field.id} id={field.id} label={field.id}>
                    {field.content}
                  </RegionItem>
                )),
              )}
            </Region>
          )),
          !!actions?.length && (
            <Region
              key="actions"
              id={`${id}.actions`}
              settings={{
                layout: { mode: 'flex', direction: 'row', justify: 'flex-end', align: 'center', gap: '0.5rem' },
                rules: { block: true },
              }}
            >
              {actions.map((action) => (
                <RegionItem key={action.id} id={action.id} label={action.id}>
                  {typeof action.content === 'function' ? action.content(formId) : action.content}
                </RegionItem>
              ))}
            </Region>
          ),
        )}
      </Region>
    </form>
  );
};
