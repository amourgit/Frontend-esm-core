import React, { useState } from 'react';
import {
  RequestForm,
  type RequestFormPayload,
  type RequestFormSchema,
  type RequestFormValues,
} from '@egen/ui-kit/components/forms/request-form';
import type { UiKitComponentEntry } from '../../../kit/types';
import { toast } from 'sonner';

// =============================================================================
//  request-form — entrée vitrine (catalog). Schéma de démonstration uniquement.
// =============================================================================

const LEAVE_SCHEMA: RequestFormSchema = {
  id: 'demo-leave-request',
  type: 'leave',
  title: 'Demande de congé',
  description: 'Formulaire universel de demande RH — moteur à sections et règles conditionnelles.',
  version: 1,
  sections: [
    {
      id: 'identification',
      title: 'Identification de la demande',
      level: 'M',
      fields: [
        {
          key: 'requestType',
          label: 'Type de demande',
          type: 'select',
          level: 'M',
          span: 2,
          options: [
            { value: 'leave', label: 'Congé', meta: { family: 'time-off' } },
            { value: 'absence', label: 'Absence', meta: { family: 'time-off' } },
            { value: 'attestation', label: 'Attestation administrative', meta: { family: 'admin' } },
          ],
        },
        {
          key: 'object',
          label: 'Objet de la demande',
          level: 'M',
          placeholder: 'Ex. : Congé annuel de printemps',
          validation: { maxLength: 120 },
        },
        {
          key: 'priority',
          label: 'Priorité',
          type: 'radio',
          level: 'C',
          required: false,
          options: [
            { value: 'normal', label: 'Normale' },
            { value: 'high', label: 'Haute' },
            { value: 'urgent', label: 'Urgente' },
          ],
        },
        {
          key: 'confidential',
          label: 'Demande confidentielle',
          type: 'switch',
          level: 'C',
          required: false,
        },
      ],
    },
    {
      id: 'applicant',
      title: 'Identification du demandeur',
      level: 'M',
      description: 'Informations récupérées automatiquement depuis le dossier RH.',
      fields: [
        { key: 'email', label: 'E-mail professionnel', level: 'A', auto: 'requester.email' },
        { key: 'manager', label: 'Responsable hiérarchique', level: 'A', auto: 'requester.manager' },
        {
          key: 'phone',
          label: 'Téléphone de contact pendant la demande',
          type: 'tel',
          level: 'C',
          visibleWhen: { field: 'confidential', op: 'eq', value: true },
        },
      ],
    },
    {
      id: 'justification',
      title: 'Motif et justification',
      level: 'M',
      fields: [
        {
          key: 'reason',
          label: 'Motif principal',
          type: 'select',
          level: 'M',
          // Les options dépendent du type de demande choisi : réactivité.
          options: (c) =>
            c.values.requestType === 'absence'
              ? [
                  { value: 'sick', label: 'Maladie' },
                  { value: 'family', label: 'Événement familial' },
                  { value: 'personal', label: 'Personnel' },
                ]
              : [
                  { value: 'annual', label: 'Congé annuel' },
                  { value: 'recovery', label: 'Repos / récupération' },
                  { value: 'family', label: 'Événement familial' },
                  { value: 'medical', label: 'Motif médical' },
                  { value: 'other', label: 'Autre motif' },
                ],
        },
        {
          key: 'justification',
          label: 'Justification détaillée',
          type: 'textarea',
          level: 'M',
          rows: 4,
          placeholder: 'Précisez le contexte de votre demande…',
          validation: { minLength: 10, maxLength: 2000 },
        },
        {
          key: 'subReason',
          label: 'Sous-motif',
          type: 'select',
          level: 'C',
          visibleWhen: { field: 'reason', op: 'eq', value: 'other' },
          options: [
            { value: 'travel', label: 'Déplacement' },
            { value: 'study', label: 'Études' },
            { value: 'personal', label: 'Affaire personnelle' },
          ],
        },
      ],
    },
    {
      id: 'details',
      title: 'Informations complémentaires',
      level: 'C',
      visibleWhen: { field: 'requestType', op: 'in', value: ['leave', 'absence'] },
      fields: [
        { key: 'startDate', label: 'Date de début', type: 'date', level: 'M', span: 1 },
        { key: 'endDate', label: 'Date de fin', type: 'date', level: 'M', span: 1 },
        {
          key: 'days',
          label: 'Nombre de jours',
          level: 'D',
          derive: (c) => {
            const s = c.values.startDate;
            const e = c.values.endDate;
            if (typeof s !== 'string' || typeof e !== 'string' || !s || !e) return '—';
            const diff = Math.round((Date.parse(e) - Date.parse(s)) / 86_400_000) + 1;
            return diff > 0 ? `${diff} jour${diff > 1 ? 's' : ''}` : '—';
          },
        },
        {
          key: 'address',
          label: 'Adresse pendant la période',
          level: 'C',
          visibleWhen: { field: 'reason', op: 'eq', value: 'travel' },
          span: 2,
        },
        {
          key: 'replacement',
          label: 'Personne remplaçante',
          type: 'select',
          level: 'C',
          options: [
            { value: 'none', label: 'Aucun remplaçant' },
            { value: 'colleague', label: 'Collègue de service' },
            { value: 'external', label: 'Remplaçant externe' },
          ],
        },
        {
          key: 'balance',
          label: 'Solde disponible',
          level: 'A',
          auto: () => '18,5 jour(s) — calculé par le moteur RH',
        },
      ],
    },
    {
      id: 'attachments',
      title: 'Pièces justificatives',
      level: 'C',
      fields: [
        {
          key: 'justificatif',
          label: 'Justificatif',
          type: 'file',
          level: 'C',
          requiredWhen: { field: 'reason', op: 'in', value: ['medical', 'family'] },
          accept: '.pdf,.jpg,.jpeg,.png',
          maxFileSize: 5 * 1024 * 1024,
          description: 'Obligatoire pour les motifs médical et familial.',
        },
        {
          key: 'additionalDocs',
          label: 'Documents complémentaires',
          type: 'file',
          level: 'O',
          multiple: true,
          accept: '.pdf,.jpg,.jpeg,.png',
        },
      ],
    },
    {
      id: 'declarations',
      title: 'Déclarations du demandeur',
      level: 'M',
      fields: [
        {
          key: 'accuracy',
          label: 'J’atteste l’exactitude des informations fournies',
          type: 'checkbox',
          level: 'M',
        },
        {
          key: 'commitment',
          label: 'Je m’engage à fournir tout justificatif complémentaire demandé',
          type: 'checkbox',
          level: 'O',
        },
      ],
    },
    {
      id: 'internal',
      title: 'Traitement RH',
      level: 'R',
      description: 'Réservé aux gestionnaires — jamais affiché au demandeur.',
      fields: [
        { key: 'hrAnalysis', label: 'Analyse interne', type: 'textarea', level: 'R' },
        { key: 'decision', label: 'Décision', level: 'R' },
      ],
    },
  ],
};

const DEMO_REQUESTER = {
  fullName: 'Nadia Mensah',
  matricule: 'RH-0001',
  email: 'nadia.mensah@example.invalid',
  phone: '+241 06 000 00 01',
  jobTitle: 'Enseignante-chercheure',
  department: 'Informatique',
  direction: 'Direction de la recherche',
  establishment: 'Université EGEN',
  legalEntity: 'EGEN SA',
  manager: 'Pr. Ali Benali',
  contractType: 'CDI',
  hireDate: '2024-09-01',
  status: 'ACTIVE',
  photoUrl: 'https://randomuser.me/api/portraits/women/0.jpg',
};

function RequestFormDemo() {
  const [values, setValues] = useState<RequestFormValues>({});
  const [lastPayload, setLastPayload] = useState<RequestFormPayload | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <RequestForm
        schema={LEAVE_SCHEMA}
        requester={DEMO_REQUESTER}
        recipient={{
          organization: 'EGEN SA',
          service: 'Direction des ressources humaines',
          manager: 'Pr. Ali Benali',
          hrManager: 'Gestionnaire RH — pôle congés',
          validationRoute: 'Responsable hiérarchique → Gestionnaire RH',
        }}
        values={values}
        onValuesChange={setValues}
        submit={{
          // Démo : pas d'endpoint réel — la charge utile est affichée et notifiée.
          onSubmit: async (payload) => {
            setLastPayload(payload);
            toast.success(`Demande ${payload.reference} enregistrée (démo)`);
            return { demo: true };
          },
          successUrl: undefined,
          errorUrl: undefined,
        }}
      />
      {lastPayload && (
        <details className="rounded-lg border p-3 text-xs">
          <summary className="cursor-pointer font-medium">Charge utile soumise (JSON)</summary>
          <pre className="mt-2 overflow-auto">{JSON.stringify(
            { ...lastPayload, values: Object.fromEntries(Object.entries(lastPayload.values).filter(([, v]) => !(v instanceof File))) },
            null,
            2,
          )}</pre>
        </details>
      )}
    </div>
  );
}

const entry: UiKitComponentEntry = {
  name: 'request-form',
  description:
    'Formulaire universel de demande RH (@egen/ui-kit) : sections, champs typés, niveaux M/C/O/A/R/D/X, règles conditionnelles réactives, pièces jointes, déclarations et soumission configurable (endpoint, callbacks, URLs de redirection).',
  component: RequestFormDemo as unknown as React.ComponentType<Record<string, unknown>>,
  usage: `import { RequestForm } from '@egen/ui-kit/components/forms/request-form';

<RequestForm
  schema={leaveSchema}               // sections + champs + conditions
  requester={currentUser}            // carte identité + champs 'A'
  recipient={{ service: 'RH' }}      // carte destinataire
  values={values} onValuesChange={setValues}
  submit={{
    endpoint: '/api/demandes',       // POST JSON ou FormData (fichiers)
    onSubmit: async (payload) => {}, // prioritaire sur endpoint
    successUrl: '/demandes/merci',   // redirection après succès
    errorUrl: '/demandes/erreur',    // redirection en cas d'erreur
  }}
  navigate={(url) => router.push(url)} // injectable (SPA)
/>

// Schéma : chaque champ porte key/label/type/level (M,C,O,A,R,D,X),
// visibleWhen / requiredWhen / disabledWhen (conditions réactives),
// options (statiques ou fonction du contexte), derive (niveau D),
// auto (niveau A : 'requester.email', 'now', fonction…).`,
  propsDoc: [
    { name: 'schema', type: 'RequestFormSchema', description: 'Sections, champs, niveaux et règles — tout le formulaire est déclaratif' },
    { name: 'requester / recipient', type: 'RequesterProfile / RequestRecipient', description: 'Cartes d’identité et source des champs automatiques (A)' },
    { name: 'values / defaultValues / onValuesChange', type: 'RequestFormValues', description: 'Contrôle total ou partiel des réponses' },
    { name: 'submit', type: 'RequestFormSubmitConfig', description: 'endpoint, method, headers, buildPayload, onSubmit, successUrl, errorUrl, onSuccess, onError' },
    { name: 'navigate', type: '(url) => void', description: 'Redirection injectable pour les SPA (défaut : location.assign)' },
    { name: 'labels', type: 'Partial<RequestFormLabels>', description: 'Surcharge i18n des libellés (niveaux, boutons, messages)' },
    { name: 'readOnly / hideRequesterCard / hideRecipientCard', type: 'boolean', description: 'Modes consultation et affichage des cartes' },
    { name: 'cancelUrl / onCancel / footer', type: 'string / fn / ReactNode', description: 'Annulation et contenu de pied de formulaire' },
    { name: 'renderField', type: '(field, state) => ReactNode', description: 'Échappatoire de rendu par champ' },
  ],
};

export default entry;
