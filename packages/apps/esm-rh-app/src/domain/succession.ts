// Succession : qui pourrait reprendre un poste, et quand.

export interface Successor {
  positionId: string;
  personId: string;
  readiness: 'NOW' | 'WITHIN_YEAR' | 'LATER';
}
