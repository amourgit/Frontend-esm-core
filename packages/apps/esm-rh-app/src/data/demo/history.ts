// Historique de démonstration : plusieurs années d'exploitation, générées de façon
// déterministe (mêmes données d'entrée → même historique). Rien ici ne sert en production.
import type { DateOnly } from '../../domain/dates';
import type { Assignment, Employment, Person, Position } from '../../domain/hr';
import { emptyProfile, type PosteProfile, type SectionRecord } from '../../domain/poste/profile';
import type { JourneyTemplate } from '../../domain/journey-templates';
import type { TrainingCourse, TrainingEnrollment } from '../../domain/training';
import type { DemoRhData } from './seed';

const day = (year: number, month: number, date: number): DateOnly =>
  `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}` as DateOnly;

const hash = (text: string): number => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);

type Family = 'direction' | 'teaching' | 'finance' | 'it' | 'support';

function familyOf(title: string): Family {
  const t = title.toLowerCase();
  if (/directeur|doyen|recteur|chef|responsable|secrétaire général/.test(t)) return 'direction';
  if (/enseign|professeur|maître|assistant|chercheur|doctorant/.test(t)) return 'teaching';
  if (/compt|financ|budget|paie|achat/.test(t)) return 'finance';
  if (/informati|développ|système|réseau|technicien/.test(t)) return 'it';
  return 'support';
}

const PROFILES: Record<
  Family,
  {
    functional: string;
    grade: string;
    family: string;
    education: string;
    years: number;
    missions: string[];
    technical: string[];
    soft: string[];
  }
> = {
  direction: {
    functional: 'MANAGEMENT',
    grade: 'EXECUTIVE',
    family: 'Direction et encadrement',
    education: 'Bac+5',
    years: 8,
    missions: ['Fixer les objectifs de la structure', 'Encadrer les équipes', 'Rendre compte à la direction'],
    technical: ['Pilotage stratégique', 'Gestion budgétaire'],
    soft: ['Leadership', 'Capacité décisionnelle'],
  },
  teaching: {
    functional: 'EXPERT',
    grade: 'MANAGER',
    family: 'Enseignement et recherche',
    education: 'Doctorat',
    years: 3,
    missions: ['Assurer les enseignements', 'Encadrer les étudiants', 'Conduire des travaux de recherche'],
    technical: ['Pédagogie universitaire', 'Méthodologie de recherche'],
    soft: ['Communication', 'Rigueur'],
  },
  finance: {
    functional: 'SUPPORT',
    grade: 'MANAGER',
    family: 'Filière financière',
    education: 'Bac+3',
    years: 5,
    missions: ['Tenir la comptabilité', 'Suivre l’exécution du budget', 'Préparer les clôtures'],
    technical: ['Comptabilité générale', 'Fiscalité'],
    soft: ['Rigueur', 'Organisation'],
  },
  it: {
    functional: 'EXPERT',
    grade: 'SUPERVISOR',
    family: 'Systèmes d’information',
    education: 'Bac+3',
    years: 3,
    missions: ['Maintenir les services numériques', 'Assister les utilisateurs', 'Sécuriser les accès'],
    technical: ['Administration système', 'Réseaux'],
    soft: ['Travail en équipe', 'Réactivité'],
  },
  support: {
    functional: 'SUPPORT',
    grade: 'STAFF',
    family: 'Administration',
    education: 'Bac+2',
    years: 2,
    missions: ['Traiter les dossiers', 'Accueillir et orienter', 'Tenir les registres à jour'],
    technical: ['Bureautique', 'Classement et archivage'],
    soft: ['Organisation', 'Sens du service'],
  },
};

function buildPosteProfile(position: Position, positions: Position[], holders: number): PosteProfile {
  const seed = hash(position.id);
  const model = PROFILES[familyOf(position.title)];
  const since = 2019 + (seed % 4);
  const reports = positions.filter((p) => p.reportsToPositionId === position.id).length;
  const capacity = Math.max(1, holders);
  const one = (record: SectionRecord) => [record];
  const rated = (names: string[]) => names.map((name, i) => ({ name, level: i === 0 ? 'ADVANCED' : 'INTERMEDIATE' }));

  const sections: PosteProfile['sections'] = {
    identification: one({
      shortTitle: position.title.slice(0, 24),
      internalCode: `${position.code}-${since}`,
      purpose: model.missions[0],
      description: `${position.title} : ${model.missions.join(', ').toLowerCase()}.`,
    }),
    classification: one({
      organisational: ['ORGANIC', 'STRUCTURAL'],
      budgetary: 'BUDGETED',
      funding: seed % 7 === 0 ? 'PARTIAL' : 'AVAILABLE',
      functional: model.functional,
      temporal: 'PERMANENT',
    }),
    attachment: one({
      establishment: 'Université',
      site: seed % 3 === 0 ? 'Campus Sciences' : 'Campus principal',
      attachedOn: day(since, 1, 7),
    }),
    profession: one({
      family: model.family,
      grade: model.grade,
      category: model.grade === 'STAFF' ? 'B' : 'A',
      framework: 'Statut des employés de l’établissement',
    }),
    responsibilities: one({ missions: model.missions, authority: reports > 0, plannedReports: reports }),
    conditions: one({
      workplace: 'Libreville',
      mode: seed % 5 === 0 ? 'HYBRID' : 'ONSITE',
      regime: 'FULL_TIME',
      weeklyHours: 40,
      nightWork: false,
      travel: model.functional === 'MANAGEMENT' ? 'OCCASIONAL' : 'NONE',
      equipment: ['Ordinateur'],
    }),
    skills: one({
      education: model.education,
      experienceYears: model.years,
      technical: rated(model.technical),
      behavioural: rated(model.soft),
    }),
    budget: [2025, 2026].map((year) => ({
      reference: `AUT-${year}-${position.code}`,
      year,
      authorised: capacity,
      funded: capacity,
      amount: (model.years + 4) * 1_200_000 * capacity,
      source: 'OWN',
      line: `64-${100 + (seed % 800)}`,
      approvedOn: day(year - 1, 12, 15),
      approvedBy: 'Conseil d’administration',
    })),
    occupancy: one({
      mode: capacity > 1 ? 'MULTIPLE' : 'INDIVIDUAL',
      capacity,
      outsideDimension: 'APPROVAL',
      replacement: true,
      mobility: true,
      cumulation: false,
      approver: 'Direction des ressources humaines',
    }),
    documents: [
      {
        kind: 'CREATION',
        reference: `DEC-${since}-${100 + (seed % 900)}`,
        date: day(since, 1, 7),
        signedBy: 'Recteur',
      },
      {
        kind: 'DESCRIPTION',
        reference: `FDP-${position.code}`,
        date: day(since, 2, 3),
        signedBy: 'Directeur des ressources humaines',
      },
    ],
  };

  // Créé, validé, publié, puis revu au fil des années.
  const history: Array<[string, DateOnly, string]> = [
    ['identification', day(since, 1, 7), 'Création du poste'],
    ['lifecycle', day(since, 1, 14), 'IN_REVIEW'],
    ['lifecycle', day(since, 1, 28), 'APPROVED'],
    ['lifecycle', day(since, 2, 1), 'ACTIVE'],
    ['skills', day(since + 1, 6, 12), 'Actualisation du profil attendu'],
    ['responsibilities', day(since + 2, 9, 4), 'Réorganisation du service'],
    ['budget', day(2025, 12, 15), 'Autorisation budgétaire 2026'],
  ];
  return {
    ...emptyProfile(position.id, position.status === 'CLOSED' ? 'ARCHIVED' : 'ACTIVE'),
    sections,
    version: history.length + 1,
    revisions: history.map(([section, date, note], i) => ({ section, date, note, version: i + 2 })),
  };
}

const COURSES: TrainingCourse[] = [
  { id: 'course-secourisme', title: 'Sauveteur secouriste du travail', hours: 14, validityMonths: 24 },
  { id: 'course-incendie', title: 'Sécurité incendie et évacuation', hours: 7, validityMonths: 12 },
  { id: 'course-bureautique', title: 'Bureautique avancée', hours: 21 },
  { id: 'course-management', title: 'Management d’équipe', hours: 35 },
  { id: 'course-donnees', title: 'Protection des données personnelles', hours: 4, validityMonths: 36 },
  { id: 'course-pedagogie', title: 'Pédagogie universitaire', hours: 28 },
];

const TEMPLATES: JourneyTemplate[] = [
  {
    id: 'template-arrivee',
    name: 'Arrivée d’un agent',
    kind: 'ONBOARDING',
    automatic: false,
    tasks: [
      { title: 'Préparer le poste de travail', offsetDays: -5 },
      { title: 'Remettre le règlement intérieur', offsetDays: 0, responsible: 'manager' },
      { title: 'Point d’étape à un mois', offsetDays: 30, responsible: 'manager' },
    ],
  },
  {
    id: 'template-depart',
    name: 'Départ d’un agent',
    kind: 'OFFBOARDING',
    automatic: false,
    tasks: [
      { title: 'Récupérer le matériel', offsetDays: 0 },
      { title: 'Fermer les accès', offsetDays: 0 },
      { title: 'Établir le certificat de travail', offsetDays: 7 },
    ],
  },
];

// [prénom, nom, arrivée, départ, motif, genre, portrait randomuser.me]
const FORMER: Array<[string, string, number, number, string, 'F' | 'M', number]> = [
  ['Brigitte', 'Moussavou', 2019, 2022, 'RETIREMENT', 'F', 20],
  ['Serge', 'Ndong', 2019, 2023, 'RESIGNATION', 'M', 20],
  ['Clarisse', 'Obame', 2020, 2023, 'END_OF_CONTRACT', 'F', 21],
  ['Patrick', 'Mba', 2020, 2024, 'MUTUAL_AGREEMENT', 'M', 21],
  ['Estelle', 'Nguema', 2021, 2024, 'RESIGNATION', 'F', 22],
  ['Hervé', 'Koumba', 2019, 2025, 'RETIREMENT', 'M', 22],
  ['Nadine', 'Ella', 2022, 2025, 'END_OF_CONTRACT', 'F', 23],
  ['Fabrice', 'Ovono', 2021, 2026, 'RESIGNATION', 'M', 23],
];

export function withHistory(data: DemoRhData, today: DateOnly): DemoRhData {
  const open = data.assignments.filter(
    (a) => a.startDate <= today && (!a.endDate || a.endDate >= today) && a.kind !== 'interim',
  );
  const posteProfiles = data.positions.map((position) =>
    buildPosteProfile(position, data.positions, open.filter((a) => a.positionId === position.id).length),
  );

  // Anciens agents : présents dans les registres, partis depuis.
  const employer = data.employments[0].legalEmployerDimensionId;
  const persons: Person[] = [];
  const employments: Employment[] = [];
  const assignments: Assignment[] = [];
  FORMER.forEach(([firstName, lastName, from, to, departureReason, gender, portrait], i) => {
    const personId = `person-former-${i + 1}`;
    const employmentId = `employment-former-${i + 1}`;
    const position = data.positions[(i * 5 + 3) % data.positions.length];
    persons.push({
      id: personId,
      firstName,
      lastName,
      gender,
      photoUrl: `https://randomuser.me/api/portraits/${gender === 'F' ? 'women' : 'men'}/${portrait}.jpg`,
      matricule: `ANC-${from}-${String(i + 1).padStart(3, '0')}`,
      status: 'LEFT' as Person['status'],
      hireDate: day(from, 2, 1),
    });
    employments.push({
      id: employmentId,
      personId,
      legalEmployerDimensionId: employer,
      contractType: 'CDI',
      startDate: day(from, 2, 1),
      endDate: day(to, 6, 30),
      status: 'TERMINATED',
      departureReason,
      positionTitle: position.title,
    });
    assignments.push({
      id: `assignment-former-${i + 1}`,
      employmentId,
      positionId: position.id,
      kind: 'primary',
      startDate: day(from, 2, 1),
      endDate: day(to, 6, 30),
      fte: 1,
      status: 'ENDED' as Assignment['status'],
    });
  });

  // Congés et frais des années passées, à partir du dernier droit ouvert de chaque relation.
  // Un droit « en cours aujourd’hui » viderait l’historique dès que la graine date d’un an.
  const year = Number(today.slice(0, 4));
  const latest = new Map<string, (typeof data.leaveAllocations)[number]>();
  for (const allocation of data.leaveAllocations) {
    const key = `${allocation.employmentId}|${allocation.leaveTypeId}`;
    if (allocation.fromDate <= today && allocation.fromDate >= (latest.get(key)?.fromDate ?? '')) {
      latest.set(key, allocation);
    }
  }
  const current = [...latest.values()];
  const past = current.flatMap((allocation) => {
    const employment = data.employments.find((e) => e.id === allocation.employmentId);
    const from = Math.max(2021, Number(employment?.startDate.slice(0, 4) ?? year));
    return Array.from({ length: Math.max(0, year - from) }, (_, i) => ({ allocation, year: from + i }));
  });
  const known = new Set(
    data.leaveAllocations.map((a) => `${a.employmentId}|${a.leaveTypeId}|${a.fromDate.slice(0, 4)}`),
  );
  const history = past.filter((p) => !known.has(`${p.allocation.employmentId}|${p.allocation.leaveTypeId}|${p.year}`));

  const enrollments: TrainingEnrollment[] = data.employments.flatMap((employment, i) =>
    COURSES.filter((_, c) => (hash(employment.personId) + c) % 3 === 0).map((course, c) => ({
      id: `training-seed-${i}-${c}`,
      courseId: course.id,
      personId: employment.personId,
      date: day(Math.max(2022, year - 1 - ((i + c) % 4)), 1 + ((i + c * 3) % 12), 10),
      status: 'COMPLETED' as const,
    })),
  );

  return {
    ...data,
    persons: [...data.persons, ...persons],
    employments: [...data.employments, ...employments],
    assignments: [...data.assignments, ...assignments],
    leaveAllocations: [
      ...data.leaveAllocations,
      ...history.map(({ allocation, year: y }, i) => ({
        ...allocation,
        id: `allocation-hist-${i}`,
        fromDate: day(y, 1, 1),
        toDate: day(y, 12, 31),
        carried: 0,
      })),
    ],
    leaveRequests: [
      ...data.leaveRequests,
      ...history.map(({ allocation, year: y }, i) => ({
        id: `leave-hist-${i}`,
        employmentId: allocation.employmentId,
        leaveTypeId: allocation.leaveTypeId,
        fromDate: day(y, 7 + (i % 2), 6),
        toDate: day(y, 7 + (i % 2), 17),
        halfDay: false,
        totalDays: 10,
        reason: 'Congé annuel',
        status: 'APPROVED' as const,
        decidedAt: day(y, 6, 15),
        createdAt: day(y, 6, 1),
      })),
    ],
    expenseClaims: [
      ...data.expenseClaims,
      ...history.slice(0, 40).map(({ allocation, year: y }, i) => ({
        id: `expense-hist-${i}`,
        employmentId: allocation.employmentId,
        kind: i % 2 ? 'mission' : 'transport',
        label: i % 2 ? 'Mission de terrain' : 'Frais de transport',
        amount: 25_000 + (i % 9) * 7_500,
        currency: 'XAF',
        incurredAt: day(y, 3 + (i % 8), 12),
        status: 'PAID' as const,
      })),
    ],
    posteProfiles,
    trainingCourses: COURSES,
    trainingEnrollments: enrollments,
    journeyTemplates: TEMPLATES,
    successionPlans: [
      ...data.successionPlans,
      ...data.positions
        .filter((position) => !data.successionPlans.some((plan) => plan.positionId === position.id))
        .slice(0, 6)
        .map((position, i) => ({
          id: `succession-hist-${i}`,
          positionId: position.id,
          successorEmploymentId: data.employments[(i * 3 + 2) % data.employments.length].id,
          readiness: 2 + (i % 3),
          status: 'IDENTIFIED' as const,
        })),
    ],
  };
}
