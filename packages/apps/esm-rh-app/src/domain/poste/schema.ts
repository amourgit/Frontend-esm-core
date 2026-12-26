// Fiche de poste : les 12 blocs décrits comme des données. Ajouter un champ = ajouter une ligne.
// L'identité, la Dimension, le métier, la hiérarchie et l'occupation restent sur le référentiel
// (Position, Assignment) : la fiche ne les recopie pas.

export interface Label {
  fr: string;
  en: string;
}

export type FieldType = 'text' | 'long' | 'date' | 'number' | 'boolean' | 'choice' | 'multi' | 'list' | 'rated' | 'file';

export interface FieldDef {
  key: string;
  label: Label;
  type: FieldType;
  /** Valeurs de départ « CODE:Libellé » ; chaque organisation peut les compléter. */
  options?: string[];
  required?: boolean;
}

export interface SectionDef {
  id: string;
  /** 1 : fondamental · 2 : organisationnel et professionnel · 3 : administratif et budgétaire. */
  level: 1 | 2 | 3;
  title: Label;
  /** Plusieurs enregistrements possibles (autorisations budgétaires, documents…). */
  repeatable?: boolean;
  fields: FieldDef[];
}

const f = (key: string, type: FieldType, fr: string, en: string, options?: string, required?: boolean): FieldDef => ({
  key,
  type,
  label: { fr, en },
  options: options?.split('|'),
  required,
});

const LEVELS = 'BASIC:Débutant|INTERMEDIATE:Intermédiaire|ADVANCED:Avancé|EXPERT:Expert';

export const POSTE_SECTIONS: SectionDef[] = [
  { id: 'identification', level: 1, title: { fr: 'Identification', en: 'Identification' }, fields: [
    f('shortTitle', 'text', 'Intitulé abrégé', 'Short title'),
    f('internalCode', 'text', 'Code interne', 'Internal code'),
    f('purpose', 'long', 'Objectif du poste', 'Purpose'),
    f('description', 'long', 'Description', 'Description'),
    f('notes', 'long', 'Observations', 'Notes'),
  ] },
  { id: 'classification', level: 1, title: { fr: 'Classification', en: 'Classification' }, fields: [
    f('organisational', 'multi', 'Nature organisationnelle', 'Organisational nature', 'ORGANIC:Organique|NON_ORGANIC:Non organique|STRUCTURAL:Structurel|OFF_STRUCTURE:Hors structure|TEMPORARY:Temporaire', true),
    f('budgetary', 'choice', 'Nature budgétaire', 'Budget nature', 'BUDGETED:Budgétaire|UNBUDGETED:Non budgétaire|COFUNDED:Cofinancé|SUBSIDISED:Subventionné|SELF_FUNDED:Autofinancé'),
    f('funding', 'choice', 'Statut de financement', 'Funding status', 'PLANNED:Prévu|APPROVED:Approuvé|AVAILABLE:Disponible|PARTIAL:Partiel|EXHAUSTED:Épuisé|NONE:Non financé'),
    f('functional', 'choice', 'Nature fonctionnelle', 'Functional nature', 'MANAGEMENT:Direction|SUPERVISION:Encadrement|OPERATIONAL:Opérationnel|SUPPORT:Support|TRANSVERSAL:Transversal|COORDINATION:Coordination|EXPERT:Expertise|ADVISORY:Conseil', true),
    f('temporal', 'choice', 'Nature temporelle', 'Duration', 'PERMANENT:Permanent|TEMPORARY:Temporaire|SEASONAL:Saisonnier|OCCASIONAL:Occasionnel|PROJECT:Projet', true),
    f('endsOn', 'date', 'Fin prévue (poste non permanent)', 'Planned end'),
  ] },
  { id: 'attachment', level: 1, title: { fr: 'Rattachement', en: 'Attachment' }, fields: [
    f('establishment', 'text', 'Établissement', 'Establishment'),
    f('site', 'text', 'Site de rattachement', 'Site'),
    f('attachedOn', 'date', 'Date de rattachement', 'Attached on'),
  ] },
  { id: 'profession', level: 1, title: { fr: 'Référentiel professionnel', en: 'Professional reference' }, fields: [
    f('speciality', 'text', 'Spécialité', 'Speciality'),
    f('secondaryJobs', 'list', 'Emplois secondaires', 'Secondary jobs'),
    f('family', 'text', 'Filière professionnelle', 'Job family'),
    f('grade', 'choice', 'Niveau professionnel', 'Grade', 'EXECUTIVE:Cadre supérieur|MANAGER:Cadre|SUPERVISOR:Agent de maîtrise|STAFF:Employé|WORKER:Ouvrier'),
    f('category', 'choice', 'Catégorie', 'Category', 'A:Catégorie A|B:Catégorie B|C:Catégorie C'),
    f('framework', 'text', 'Convention ou statut applicable', 'Applicable agreement'),
  ] },
  { id: 'responsibilities', level: 2, title: { fr: 'Responsabilités', en: 'Responsibilities' }, fields: [
    f('missions', 'list', 'Missions principales', 'Main duties'),
    f('authority', 'boolean', 'Autorité hiérarchique', 'Line authority'),
    f('plannedReports', 'number', 'Collaborateurs prévus', 'Planned reports'),
    f('functionalManager', 'text', 'Responsable fonctionnel', 'Functional manager'),
    f('partners', 'list', 'Postes et structures partenaires', 'Internal partners'),
    f('external', 'list', 'Relations externes', 'External contacts'),
  ] },
  { id: 'conditions', level: 2, title: { fr: 'Conditions d’exercice', en: 'Working conditions' }, fields: [
    f('workplace', 'text', 'Lieu de travail', 'Workplace'),
    f('mode', 'choice', 'Mode de travail', 'Work mode', 'ONSITE:Présentiel|HYBRID:Hybride|REMOTE:À distance'),
    f('regime', 'choice', 'Régime horaire', 'Schedule', 'FULL_TIME:Temps plein|PART_TIME:Temps partiel|SHIFT:Rotation'),
    f('weeklyHours', 'number', 'Durée hebdomadaire (h)', 'Weekly hours'),
    f('nightWork', 'boolean', 'Travail de nuit', 'Night work'),
    f('travel', 'choice', 'Déplacements', 'Travel', 'NONE:Aucun|OCCASIONAL:Occasionnels|FREQUENT:Fréquents'),
    f('equipment', 'list', 'Équipements nécessaires', 'Equipment'),
    f('risks', 'list', 'Risques professionnels', 'Occupational risks'),
  ] },
  { id: 'skills', level: 2, title: { fr: 'Compétences et qualifications', en: 'Skills and qualifications' }, fields: [
    f('education', 'text', 'Niveau d’études minimum', 'Minimum education'),
    f('experienceYears', 'number', 'Expérience minimale (années)', 'Minimum experience'),
    f('diplomas', 'list', 'Diplômes et certifications', 'Diplomas and certifications'),
    f('technical', 'rated', 'Compétences techniques', 'Technical skills', LEVELS),
    f('behavioural', 'rated', 'Compétences comportementales', 'Soft skills', LEVELS),
    f('clearances', 'list', 'Habilitations et autorisations', 'Clearances'),
  ] },
  { id: 'budget', level: 3, repeatable: true, title: { fr: 'Autorisations budgétaires', en: 'Budget authorisations' }, fields: [
    f('reference', 'text', 'Référence', 'Reference', undefined, true),
    f('year', 'number', 'Exercice', 'Fiscal year', undefined, true),
    f('authorised', 'number', 'Positions autorisées', 'Authorised'),
    f('funded', 'number', 'Positions financées', 'Funded'),
    f('amount', 'number', 'Budget prévisionnel', 'Budget'),
    f('source', 'choice', 'Source de financement', 'Funding source', 'OWN:Budget propre|GRANT:Subvention|PARTNER:Partenaire|STATE:État'),
    f('line', 'text', 'Ligne budgétaire', 'Budget line'),
    f('approvedOn', 'date', 'Date d’autorisation', 'Approved on'),
    f('approvedBy', 'text', 'Autorité d’approbation', 'Approved by'),
  ] },
  { id: 'occupancy', level: 1, title: { fr: 'Règles d’occupation', en: 'Occupancy rules' }, fields: [
    f('mode', 'choice', 'Mode d’occupation', 'Occupancy mode', 'INDIVIDUAL:Individuel|SHARED:Partagé|MULTIPLE:Multiple', true),
    f('capacity', 'number', 'Capacité maximale', 'Capacity', undefined, true),
    f('outsideDimension', 'choice', 'Affectation hors Dimension', 'Outside dimension', 'FORBIDDEN:Interdite|ALLOWED:Autorisée|APPROVAL:Soumise à validation'),
    f('replacement', 'boolean', 'Remplacement autorisé', 'Replacement allowed'),
    f('mobility', 'boolean', 'Mobilité autorisée', 'Mobility allowed'),
    f('cumulation', 'boolean', 'Cumul autorisé', 'Cumulation allowed'),
    f('eligibility', 'long', 'Conditions d’éligibilité', 'Eligibility'),
    f('approver', 'text', 'Autorité habilitée', 'Approving authority'),
  ] },
  { id: 'documents', level: 3, repeatable: true, title: { fr: 'Documents', en: 'Documents' }, fields: [
    f('kind', 'choice', 'Nature', 'Kind', 'CREATION:Décision de création|ORGCHART:Organigramme approuvé|DESCRIPTION:Fiche de description|BUDGET:Autorisation budgétaire|RESTRUCTURING:Restructuration|CLASSIFICATION:Référentiel de classification|DELETION:Décision de suppression', true),
    f('reference', 'text', 'Référence', 'Reference', undefined, true),
    f('date', 'date', 'Date', 'Date'),
    f('signedBy', 'text', 'Signataire', 'Signed by'),
    f('file', 'file', 'Pièce jointe', 'Attachment'),
  ] },
];
