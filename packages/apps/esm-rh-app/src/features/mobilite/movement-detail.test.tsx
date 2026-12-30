import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ComponentContext } from '@egen-civitas/esm-react-utils';
import { describe, expect, it } from 'vitest';
import { bootstrapRhPorts } from '../../data/rh-data';
import { DEMO_EMPLOYMENT_ALI } from '../../data/demo/seed';
import { todayDateOnly } from '../../domain/dates';
import { RhDataProvider } from '../../shared/rh-data.context';
import MovementDetailPage from './movement-detail-page.component';

describe('dossier de mouvement', () => {
  it('affiche la comparaison, le circuit et l’historique d’un dossier soumis', async () => {
    const { commands, repositories } = await bootstrapRhPorts();
    const positions = (await repositories.positions.list({ page: 1, pageSize: 1000, vacantOnly: true })).items;
    const config = await repositories.mobility.config();
    // Contrôles de destination mis de côté : seul l'affichage est vérifié ici.
    config.types.find((t) => t.code === 'TRANSFER')!.rules = [];
    await commands.saveMobilityConfig(config);
    let caseId = '';
    for (const position of positions) {
      const movement = await commands.createMovement({
        employmentId: DEMO_EMPLOYMENT_ALI,
        typeCode: 'TRANSFER',
        originCode: 'HR',
        reasonCode: 'SERVICE_NEED',
        target: { positionId: position.id, fte: 1 },
        effectiveDate: todayDateOnly(),
      });
      const sent = await commands.submitMovement({ caseId: movement.id }).then(
        () => true,
        () => false,
      );
      if (sent) {
        caseId = movement.id;
        break;
      }
    }
    expect(caseId).not.toBe('');

    render(
      <ComponentContext.Provider value={{ moduleName: '@egen/esm-rh-app', featureName: 'rh', extension: undefined }}>
        <RhDataProvider>
          <MemoryRouter initialEntries={[`/rh/mobilite/${caseId}`]}>
            <Routes>
              <Route path="rh/mobilite/:id" element={<MovementDetailPage />} />
            </Routes>
          </MemoryRouter>
        </RhDataProvider>
      </ComponentContext.Provider>,
    );
    expect(await screen.findByText(/Avis du supérieur actuel/, {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
