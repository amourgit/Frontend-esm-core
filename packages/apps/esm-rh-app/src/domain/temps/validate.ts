// Contrôles de cohérence d'une configuration avant publication.
import { validation } from '../errors';
import type { DayDefinition, DayTemplate, PatternDefinition, TimeNature } from './model';

export function assertDayDefinition(definition: DayDefinition, natures: TimeNature[]): void {
  const known = new Set(natures.map((n) => n.code));
  const sorted = [...definition.segments].sort((a, b) => a.start - b.start);
  sorted.forEach((segment, index) => {
    if (!known.has(segment.nature)) throw validation(`Nature de temps inconnue : ${segment.nature}`);
    if (!Number.isInteger(segment.start) || !Number.isInteger(segment.end) || segment.start < 0) {
      throw validation('Un segment s’exprime en minutes entières positives');
    }
    if (segment.end <= segment.start) throw validation('La fin d’un segment doit suivre son début');
    if (segment.end > 2880) throw validation('Un segment ne peut dépasser le lendemain');
    if (index > 0 && segment.start < sorted[index - 1].end) throw validation('Deux segments se chevauchent');
  });
  if (definition.mode === 'FIXED' && !sorted.length) throw validation('Un gabarit fixe exige au moins un segment');
  if (definition.mode === 'FLEXIBLE') {
    const { earliestStart, latestStart } = definition;
    if (earliestStart === undefined || latestStart === undefined || earliestStart > latestStart) {
      throw validation('La fenêtre d’arrivée est incomplète ou inversée');
    }
  }
  if ((definition.mode === 'FLEXIBLE' || definition.mode === 'DURATION') && !(definition.requiredMinutes! > 0)) {
    throw validation('La durée attendue est obligatoire');
  }
}

export function assertPatternDefinition(definition: PatternDefinition, templates: DayTemplate[]): void {
  if (definition.kind === 'CYCLE') {
    if (!definition.positions.length || definition.positions.length > 366) {
      throw validation('Un cycle compte de 1 à 366 jours');
    }
    for (const id of definition.positions) {
      if (id !== null && !templates.some((t) => t.id === id)) throw validation(`Gabarit inconnu : ${id}`);
    }
  }
  if (definition.kind === 'VOLUME' && !(definition.volume && definition.volume.minutes > 0)) {
    throw validation('Un motif en volume exige une quantité');
  }
}
