import { describe, expect, it } from 'vitest';
import { buildInbox } from './build-inbox';

const overtime = (id: string, employmentId: string, approverEmploymentId: string | null) =>
  ({ id, employmentId, approverEmploymentId, date: '2026-12-01', minutes: 60, status: 'PENDING' }) as never;

describe('file « À traiter »', () => {
  const sources = {
    leave: [],
    expenses: [],
    attendance: [],
    overtime: [overtime('mine', 'ada', 'me'), overtime('other', 'ada', 'bob'), overtime('open', 'ada', null), overtime('self', 'me', null)],
  };

  it('ne montre que ce que je peux décider', () => {
    expect(buildInbox(sources, 'me', false).map((r) => r.id)).toEqual(['mine']);
    expect(buildInbox(sources, 'me', true).map((r) => r.id)).toEqual(['mine', 'open']);
  });
});
