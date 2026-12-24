/* eslint-disable testing-library/no-node-access --
   Ces tests vérifient la structure rendue (portails, conteneurs montés hors React, classes
   et attributs DOM) : il n'existe pas de requête Testing Library équivalente. */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { showModal } from '@egen/ui-kit/internal';
import { navigate, useConfig } from '@egen-civitas/esm-framework';
import ChangePasswordLink from './change-password-link.extension';

vi.mock('@egen/ui-kit/internal', async (importOriginal) => ({
  ...(await importOriginal()),
  showModal: vi.fn(),
}));

const mockShowModal = vi.mocked(showModal);

describe('ChangePasswordLink', () => {
  it('should launch the change password modal', async () => {
    const user = userEvent.setup();

    render(<ChangePasswordLink />);

    const changePasswordLink = screen.getByRole('menuitem', {
      name: /Password/i,
    });

    await user.click(changePasswordLink);

    expect(mockShowModal).toHaveBeenCalledTimes(1);
    expect(mockShowModal).toHaveBeenCalledWith('change-password-modal', {
      size: 'sm',
      closeModal: expect.any(Function),
    });
  });

  it('should open the identity provider page when configured, without showing a form', async () => {
    const user = userEvent.setup();
    mockShowModal.mockClear();
    vi.mocked(useConfig).mockReturnValue({ provider: { changePasswordUrl: '/somewhere/password' } });

    render(<ChangePasswordLink />);
    await user.click(screen.getByRole('menuitem', { name: /Password/i }));

    expect(navigate).toHaveBeenCalledWith({ to: '/somewhere/password' });
    expect(mockShowModal).not.toHaveBeenCalled();
  });
});
