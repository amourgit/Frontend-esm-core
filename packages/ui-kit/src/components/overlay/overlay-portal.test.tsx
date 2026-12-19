/* eslint-disable testing-library/no-node-access */
import React, { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { OverlayPortal } from './overlay-portal';

/** Le cas réel des menus du shell : un bouton qui bascule, et un panneau dans un portal fermé au clic extérieur. */
function Toggler({ withAnchor }: { withAnchor: boolean }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const toggle = () => setOpen((value) => !value);
  return (
    <>
      <button ref={buttonRef} onClick={toggle}>
        déclencheur
      </button>
      <p>dehors</p>
      {open && (
        <OverlayPortal onClose={toggle} anchorRef={withAnchor ? buttonRef : undefined}>
          <div role="menu">panneau</div>
        </OverlayPortal>
      )}
    </>
  );
}

describe('OverlayPortal', () => {
  it('le déclencheur ouvre puis referme (un second clic ne rouvre pas)', async () => {
    render(<Toggler withAnchor />);
    await userEvent.click(screen.getByRole('button', { name: 'déclencheur' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'déclencheur' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('marque son contenu de data-overlay-portal (détecteurs de clic extérieur)', async () => {
    render(<Toggler withAnchor />);
    await userEvent.click(screen.getByRole('button', { name: 'déclencheur' }));
    expect(screen.getByRole('menu').closest('[data-overlay-portal]')).not.toBeNull();
  });

  it('un clic extérieur ferme, un clic dans le panneau non', async () => {
    render(<Toggler withAnchor />);
    await userEvent.click(screen.getByRole('button', { name: 'déclencheur' }));
    await userEvent.click(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByText('dehors'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('sans anchorRef, le clic sur le déclencheur est un clic extérieur comme un autre', async () => {
    const onClose = vi.fn();
    render(
      <>
        <button>autre</button>
        <OverlayPortal onClose={onClose}>
          <div>panneau</div>
        </OverlayPortal>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'autre' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
