import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { getRegionSystem } from '@egen-civitas/esm-framework';
import Root from './root.component';
import { CHROME_REGIONS } from './chrome-regions';
import { isUnknownRoute } from './is-unknown-route';

vi.mock('./not-found/not-found-page.component', () => ({
  default: () => <div data-testid="not-found-page" />,
}));
vi.mock('./is-unknown-route', () => ({ isUnknownRoute: vi.fn() }));

const unknown = vi.mocked(isUnknownRoute);
/** Tout le chrome de l'ossature est-il masqué par la couche de la 404 ? */
const chromeHidden = () => {
  const tree = getRegionSystem().resolve({ includeHidden: false, keepHidden: true });
  return CHROME_REGIONS.every((id) => tree.index.get(`region:${id}`)?.hidden === true);
};
const routingEvent = () => act(() => void window.dispatchEvent(new Event('single-spa:routing-event')));

describe('esm-not-found-app Root', () => {
  beforeEach(() => unknown.mockReturnValue(true));
  beforeEach(() => {
    getRegionSystem().propose(
      'shell-test',
      { regions: Object.fromEntries(CHROME_REGIONS.map((id) => [id, { parent: null }])) },
      -10,
    );
  });

  it('route inconnue : affiche la 404 et masque le chrome (pas de TopBar)', () => {
    render(<Root />);
    expect(screen.getByTestId('not-found-page')).toBeInTheDocument();
    expect(chromeHidden()).toBe(true);
  });

  it('route connue (page interne OU externe) : ne rend RIEN et ne touche pas à la TopBar', () => {
    unknown.mockReturnValue(false);
    const { container } = render(<Root />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByTestId('not-found-page')).not.toBeInTheDocument();
    expect(chromeHidden()).toBe(false);
  });

  it('suit la navigation sans être remonté : 404 → page connue → 404', () => {
    render(<Root />);
    expect(screen.getByTestId('not-found-page')).toBeInTheDocument();

    unknown.mockReturnValue(false);
    routingEvent();
    expect(screen.queryByTestId('not-found-page')).not.toBeInTheDocument();
    expect(chromeHidden()).toBe(false);

    unknown.mockReturnValue(true);
    routingEvent();
    expect(screen.getByTestId('not-found-page')).toBeInTheDocument();
    expect(chromeHidden()).toBe(true);
  });

  it('retire sa couche au démontage pour rendre la TopBar aux autres pages', () => {
    const { unmount } = render(<Root />);
    unmount();
    expect(chromeHidden()).toBe(false);
  });

  it("cesse d'écouter le routage au démontage", () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<Root />);
    unmount();
    expect(remove).toHaveBeenCalledWith('single-spa:routing-event', expect.any(Function));
  });
});
