import type { Employment, Person, Position } from '../../domain/hr';

/** « matricule ; code du poste », une ligne par personne. Ce qui ne se résout pas est rendu tel quel. */
export function parseLines(
  text: string,
  data: { persons: Person[]; employments: Employment[]; positions: Position[] },
) {
  const lines: Array<{ employmentId: string; positionId: string }> = [];
  const rejected: string[] = [];
  for (const raw of text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)) {
    const [matricule, code] = raw.split(/[;\t,]/).map((part) => part.trim().toLowerCase());
    const person = data.persons.find((p) => matricule && p.matricule?.toLowerCase() === matricule);
    const employment = data.employments.find((e) => e.personId === person?.id && e.status === 'ACTIVE');
    const position = data.positions.find((p) => p.code.toLowerCase() === code);
    if (employment && position) lines.push({ employmentId: employment.id, positionId: position.id });
    else rejected.push(raw);
  }
  return { lines, rejected };
}
