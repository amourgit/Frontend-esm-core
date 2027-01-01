// Commission et décision : qui délibère, qui est retenu, dans quel ordre la liste d'attente remonte.
import type { DateOnly } from '../dates';
import { conflict, validation } from '../errors';
import type { RankedApplication } from './evaluation';
import type { RecruitmentApplication } from './trunk';

export interface Committee {
  offerKey: string;
  memberIds: string[];
  chairId: string;
  /** Un membre en conflit d'intérêts se retire : il ne note plus. */
  recusals: Array<{ memberId: string; reason: string; on: DateOnly }>;
}

/** Procès-verbal : ce qui a été décidé et le classement d'alors. Il ne se modifie pas. */
export interface Decision {
  id: string;
  offerKey: string;
  decidedOn: DateOnly;
  decidedBy: string;
  retained: string[];
  /** Dans l'ordre d'appel. */
  waiting: string[];
  justification?: string;
  ranking: Array<{ applicationKey: string; score: number; rank: number }>;
  committee?: { memberIds: string[]; chairId: string; recusedIds: string[] };
  /** Une décision annulée reste au dossier. */
  revoked?: { on: DateOnly; by: string; reason: string };
}

export const activeDecision = (decisions: Decision[], offerKey: string): Decision | undefined =>
  decisions.find((d) => d.offerKey === offerKey && !d.revoked);

export const sittingMembers = (committee: Committee): string[] =>
  committee.memberIds.filter((id) => !committee.recusals.some((r) => r.memberId === id));

export function assertValidCommittee(
  input: { memberIds: string[]; chairId: string },
  candidateIds: Array<string | undefined>,
): void {
  if (!input.memberIds.length) throw validation('La commission a au moins un membre');
  if (new Set(input.memberIds).size !== input.memberIds.length) throw validation('Membre en double');
  if (!input.memberIds.includes(input.chairId)) throw validation('Le président est membre de la commission');
  if (input.memberIds.some((id) => candidateIds.includes(id))) {
    throw conflict('Un candidat à l’offre ne siège pas dans sa commission');
  }
}

export function assertValidDecision(input: {
  retained: string[];
  waiting: string[];
  justification?: string;
  seats: number;
  ranked: RankedApplication[];
}): void {
  const { retained, waiting, ranked, seats } = input;
  const listed = [...retained, ...waiting];
  if (new Set(listed).size !== listed.length) throw validation('Une candidature ne figure qu’une fois');
  if (retained.length > seats) throw validation(`Pas plus de ${seats} candidature(s) retenue(s)`);
  const byKey = new Map(ranked.map((row) => [row.application.key, row]));
  if (listed.some((key) => !byKey.has(key))) {
    throw validation('Seules les candidatures évaluées et ouvertes peuvent être retenues ou mises en attente');
  }

  // Suivre le classement va de soi ; s'en écarter se motive.
  const scores = listed.map((key) => byKey.get(key)!.score);
  const lowest = Math.min(...scores);
  const skipped = ranked.some((row) => !listed.includes(row.application.key) && row.score > lowest);
  const disordered =
    waiting.some((key, i) => i > 0 && byKey.get(key)!.score > byKey.get(waiting[i - 1])!.score) ||
    waiting.some((key) => retained.some((kept) => byKey.get(key)!.score > byKey.get(kept)!.score));
  if ((skipped || disordered) && !input.justification?.trim()) {
    throw validation('La décision s’écarte du classement : motivez-la');
  }
}

/** Les retenus, où chaque désistement ou refus fait remonter le suivant de la liste d'attente. */
export function retainedKeys(decision: Decision, applications: RecruitmentApplication[]): string[] {
  const closed = (key: string) => applications.find((a) => a.key === key)?.stage === 'CLOSED';
  const kept = decision.retained.filter((key) => !closed(key));
  const promoted = decision.waiting.filter((key) => !closed(key)).slice(0, decision.retained.length - kept.length);
  return [...kept, ...promoted];
}
