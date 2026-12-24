import { describe, expect, it } from 'vitest';
import { tasksFromTemplate, type JourneyTemplate } from './journey-templates';

const template: JourneyTemplate = {
  id: 't',
  name: 'Arrivée',
  kind: 'ONBOARDING',
  automatic: true,
  tasks: [{ title: 'Préparer le poste', offsetDays: -3 }, { title: 'Point d’étape', offsetDays: 30 }],
};

describe('modèles de parcours', () => {
  it('date les tâches autour de la référence et ne les double pas', () => {
    const tasks = tasksFromTemplate(template, 'e1', '2026-03-02', []);
    expect(tasks.map((t) => t.dueDate)).toEqual(['2026-02-27', '2026-04-01']);
    const existing = tasks.map((t, i) => ({ ...t, id: String(i) }));
    expect(tasksFromTemplate(template, 'e1', '2026-03-02', existing)).toEqual([]);
  });
});
