/* eslint-disable testing-library/no-node-access --
   Ces tests vérifient la structure rendue (portails, conteneurs montés hors React, classes
   et attributs DOM) : il n'existe pas de requête Testing Library équivalente. */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { showModal } from '@egen-civitas/ui-kit/internal';
import ChangePasswordLink from './change-password-link.extension';

vi.mock('@egen-civitas/ui-kit/internal', async (importOriginal) => ({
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
});
