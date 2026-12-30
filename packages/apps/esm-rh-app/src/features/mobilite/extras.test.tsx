import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ComponentContext } from '@egen-civitas/esm-react-utils';
import { describe, expect, it } from 'vitest';
import { bootstrapRhPorts } from '../../data/rh-data';
import { addDays, todayDateOnly } from '../../domain/dates';
import { RhDataProvider } from '../../shared/rh-data.context';
import AppelsPage from './appels-page.component';
import { parseLines } from './parse-lines';

describe('appels à l’écran', () => {
  it('affiche un appel ouvert', async () => {
    const { commands, repositories } = await bootstrapRhPorts();
    const [position] = (await repositories.positions.list({ page: 1, pageSize: 1000 })).items;
    const posting = await commands.createPosting({
      title: 'Appel affiché',
      positionId: position.id,
      typeCode: 'TRANSFER',
      opensOn: todayDateOnly(),
      closesOn: addDays(todayDateOnly(), 5),
      seats: 1,
    });
    await commands.setPostingStatus({ postingId: posting.id, status: 'OPEN' });
    render(
      <ComponentContext.Provider value={{ moduleName: '@egen/esm-rh-app', featureName: 'rh', extension: undefined }}>
        <RhDataProvider>
          <MemoryRouter>
            <AppelsPage />
          </MemoryRouter>
        </RhDataProvider>
      </ComponentContext.Provider>,
    );
    expect(await screen.findByText(/Appel affiché/, {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('import de lignes', () => {
  it('résout matricule et code, et rend ce qui ne se résout pas', () => {
    const parsed = parseLines('A1 ; p-1\nZZ;P-1', {
      persons: [{ id: 'p', matricule: 'a1' }],
      employments: [{ id: 'e', personId: 'p', status: 'ACTIVE' }],
      positions: [{ id: 'pos', code: 'P-1' }],
    } as never);
    expect(parsed.lines).toEqual([{ employmentId: 'e', positionId: 'pos' }]);
    expect(parsed.rejected).toEqual(['ZZ;P-1']);
  });
});
