import { describe, expect, it } from 'vitest';
import fr from '../../../translations/fr.json';
import { personCategory } from '../../domain/hr';
import { createDemoRhPorts } from './index';
import { createSeedData } from './seed';
import { upgradeDemoState } from './upgrade';

const data = createSeedData();
const today = new Date().toISOString().slice(0, 10);

describe('données de démo — Employé / Candidat', () => {
  it('donne à chaque employé ou ancien employé un matricule unique et une date d’embauche', () => {
    const hired = data.persons.filter((p) => personCategory(p.id, data.employments, today) !== 'CANDIDATE');
    expect(hired.filter((p) => !p.matricule || !p.hireDate)).toEqual([]);
    expect(new Set(hired.map((p) => p.matricule)).size).toBe(hired.length);
  });

  it('marque « parti » les seuls anciens employés', () => {
    const wrong = data.persons.filter(
      (p) => (personCategory(p.id, data.employments, today) === 'FORMER') !== (p.status === 'LEFT'),
    );
    expect(wrong.map((p) => p.id)).toEqual([]);
  });

  it('a un libellé pour chaque genre', () => {
    for (const p of data.persons) if (p.gender) expect(fr).toHaveProperty(`rhGender_${p.gender}`);
  });

  it('répare un état enregistré sans effacer les saisies', () => {
    const old = createSeedData();
    old.persons.push({ id: 'saisie', firstName: 'A', lastName: 'B', status: 'ACTIVE', gender: 'FEMALE' as 'F' });
    const upgraded = upgradeDemoState(old);
    expect(upgraded.persons.find((p) => p.id === 'saisie')).toMatchObject({ firstName: 'A', gender: 'F' });
  });
});

describe('commandes — du candidat à l’employé', () => {
  const ports = () => createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-manager' });

  it('refuse à un candidat les actions réservées aux employés', async () => {
    const { commands } = ports();
    const candidate = await commands.createPerson({ firstName: 'Candi', lastName: 'Date' });
    expect(candidate.matricule).toBeUndefined();
    await expect(commands.addSkill({ personId: candidate.id, name: 'x', level: 1 })).rejects.toThrow(/candidat/);
  });

  it('attribue matricule et date d’embauche au premier contrat', async () => {
    const { commands, repositories } = ports();
    const candidate = await commands.createPerson({ firstName: 'Candi', lastName: 'Date' });
    const employerId = createSeedData().employments[0].legalEmployerDimensionId;
    await commands.createEmployment({
      personId: candidate.id,
      legalEmployerDimensionId: employerId,
      contractType: 'CDI',
      startDate: today,
    });
    const hired = await repositories.persons.get(candidate.id);
    expect(hired.matricule).toMatch(/^RH-\d{4}$/);
    expect(hired.hireDate).toBe(today);
  });
});

describe('matricule paramétrable et modification d’un dossier', () => {
  const ports = () => createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-manager' });

  it('numérote selon le format de l’organisation', async () => {
    const { commands, repositories } = ports();
    await commands.saveMatriculeFormat('UNI-{AAAA}-###');
    const candidate = await commands.createPerson({ firstName: 'Candi', lastName: 'Date' });
    await commands.createEmployment({
      personId: candidate.id,
      legalEmployerDimensionId: createSeedData().employments[0].legalEmployerDimensionId,
      contractType: 'CDI',
      startDate: today,
    });
    expect((await repositories.persons.get(candidate.id)).matricule).toBe(`UNI-${today.slice(0, 4)}-001`);
    await expect(commands.saveMatriculeFormat('SANS-COMPTEUR')).rejects.toThrow(/#/);
  });

  it('protège le matricule à la modification', async () => {
    const { commands } = ports();
    const [first, second] = createSeedData().persons;
    await expect(commands.updatePerson({ personId: first.id, matricule: second.matricule })).rejects.toThrow(/utilisé/);
    await expect(commands.updatePerson({ personId: first.id, matricule: '' })).rejects.toThrow(/garde/);
    const candidate = await commands.createPerson({ firstName: 'Candi', lastName: 'Date' });
    await expect(commands.updatePerson({ personId: candidate.id, matricule: 'X-1' })).rejects.toThrow(/candidat/);
    await expect(commands.updatePerson({ personId: first.id, gender: 'M' })).resolves.toMatchObject({ gender: 'M' });
  });
});
