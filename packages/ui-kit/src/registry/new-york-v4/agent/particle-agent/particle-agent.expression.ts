import { moodExpression, type Expression, type MoodName } from './particle-agent.face';
import { stateDefinition, type ParticleAgentState } from './particle-agent.states';

/** Humeur demandée : `none` (figure sans visage, comme à l'origine), `auto` (suit l'état) ou une humeur fixe. */
export type ParticleAgentMood = MoodName | 'auto' | 'none';

/** L'expression à dessiner, ou `null` : la figure reste sans visage. */
export function resolveExpression(
  mood: ParticleAgentMood,
  state: ParticleAgentState,
  overrides?: Partial<Expression>,
): Expression | null {
  if (mood === 'none') return null;
  const name = mood === 'auto' ? stateDefinition(state).mood : mood;
  return { ...moodExpression(name), ...overrides };
}
