import { todayDateOnly } from '../../domain/dates';
import { markAsEmployee, syncDeparture } from '../../domain/person-lifecycle';
import type { DemoRhData } from './seed';

const OLD_TITLES: Record<string, string> = {
  'Agent du personnel': 'Gestionnaire des employés',
  'Responsable du service du personnel': 'Responsable du service des employés',
  'Référent service du personnel': 'Référent du service des employés',
  'Membre du service du personnel': 'Membre du service des employés',
  'Mise à jour du dossier personne': 'Mise à jour du dossier employé',
  'Administration du personnel et des dossiers RH.': 'Administration des employés et des dossiers RH.',
  'Statut du personnel de l’établissement': 'Statut des employés de l’établissement',
};
const OLD_GENDERS: Record<string, 'F' | 'M'> = { FEMALE: 'F', MALE: 'M' };

function renameTitles(value: unknown): void {
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  for (const [key, item] of Object.entries(record)) {
    if (typeof item === 'string') record[key] = OLD_TITLES[item] ?? item;
    else renameTitles(item);
  }
}

/** Met un état enregistré avant la réforme Employé / Candidat au format actuel. */
export function upgradeDemoState(data: DemoRhData): DemoRhData {
  renameTitles(data);
  for (const person of data.persons) {
    if (person.gender) person.gender = OLD_GENDERS[person.gender] ?? person.gender;
    const first = data.employments
      .filter((item) => item.personId === person.id)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    if (first && (!person.matricule || !person.hireDate)) {
      const { status } = person;
      markAsEmployee(data.persons, person, first.startDate, data.matriculeFormat);
      person.status = status;
    }
    syncDeparture(person, data.employments, todayDateOnly());
  }
  return data;
}
