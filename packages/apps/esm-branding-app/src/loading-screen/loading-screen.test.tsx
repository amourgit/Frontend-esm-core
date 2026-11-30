import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useConfig } from '@egen-civitas/esm-framework';
import { configSchema, type ConfigSchema } from '../config-schema';
import LoadingScreen from './loading-screen.component';

const mockUseConfig = vi.mocked(useConfig);

/** Config par défaut du schéma (ce que l'app reçoit tant que rien n'est renseigné), avec surcharges. */
function config(
  overrides: Partial<{
    organization: Partial<ConfigSchema['organization']>;
    logo: Partial<ConfigSchema['logo']>;
    loading: Partial<ConfigSchema['loading']>;
  }> = {},
) {
  const defaults = (group: Record<string, { _default: unknown }>) =>
    Object.fromEntries(Object.entries(group).map(([key, value]) => [key, value._default]));
  return {
    organization: { ...defaults(configSchema.organization), ...overrides.organization },
    logo: { ...defaults(configSchema.logo), ...overrides.logo },
    loading: { ...defaults(configSchema.loading), ...overrides.loading },
  } as ConfigSchema;
}

describe('LoadingScreen', () => {
  beforeEach(() => {
    mockUseConfig.mockReturnValue(config());
  });

  it('affiche le logo glass EGEN (repli accessible sans WebGL)', async () => {
    render(<LoadingScreen />);

    // Le moteur glass est chargé en lazy : on attend sa résolution.
    expect(await screen.findByRole('img', { name: 'EGEN' })).toBeInTheDocument();
  });

  it('dimensionne le logo selon la configuration (loading.size)', () => {
    mockUseConfig.mockReturnValue(config({ loading: { size: 220 } }));
    render(<LoadingScreen />);

    expect(screen.getByTestId('loading-screen')).toHaveStyle({
      width: '220px',
      height: '220px',
    });
  });

  it('expose la source du slot (boot/page) pour le diagnostic', () => {
    render(<LoadingScreen source="boot" />);

    expect(screen.getByTestId('loading-screen')).toHaveAttribute('data-loading-source', 'boot');
  });
});
