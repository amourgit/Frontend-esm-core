/* eslint-disable testing-library/no-node-access, testing-library/no-container --
   Les statistiques et la racine data-view sont lues via data-stat /
   data-slot : aucune requête Testing Library (rôle, texte) ne les expose. */
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { ActivityHeatmap } from './activity-heatmap.component';

beforeAll(() => {
  if (typeof window.ResizeObserver === 'undefined') {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  }
  if (typeof window.matchMedia === 'undefined') {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
});

const DATA = [
  { date: '2026-12-25', value: 3 },
  { date: '2026-12-26', value: 5 },
  { date: '2026-12-27', value: 2 },
];

describe('ActivityHeatmap', () => {
  it('calcule et affiche les statistiques sur la fenêtre', () => {
    const { container } = render(<ActivityHeatmap data={DATA} days={7} endDate="2026-12-27" />);
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('Active days')).toBeInTheDocument();
    expect(container.querySelector('[data-stat="total"]')).toHaveTextContent('10');
    expect(container.querySelector('[data-stat="active"]')).toHaveTextContent('3');
    expect(container.querySelector('[data-stat="longest"]')).toHaveTextContent('3 days');
  });

  it('bascule de vue au clic sur un radio', () => {
    const { container } = render(<ActivityHeatmap data={DATA} days={7} endDate="2026-12-27" />);
    const root = container.querySelector('[data-slot="activity-heatmap"]') as HTMLElement;
    expect(root).toHaveAttribute('data-view', 'calendar');
    fireEvent.click(screen.getByRole('radio', { name: 'Weekdays' }));
    expect(root).toHaveAttribute('data-view', 'weekdays');
    fireEvent.click(screen.getByRole('radio', { name: 'Months' }));
    expect(root).toHaveAttribute('data-view', 'months');
  });

  it('respecte la prop view contrôlée', () => {
    const { container } = render(<ActivityHeatmap data={DATA} days={7} endDate="2026-12-27" view="months" />);
    expect(container.querySelector('[data-slot="activity-heatmap"]')).toHaveAttribute('data-view', 'months');
  });

  it('remplace les textes via labels et les jours via weekdays', () => {
    render(
      <ActivityHeatmap
        data={DATA}
        days={7}
        endDate="2026-12-27"
        locale="fr-FR"
        labels={{
          total: 'Total X',
          viewCalendar: 'Calendrier',
          weekdays: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'],
        }}
      />,
    );
    expect(screen.getByText('Total X')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Calendrier' })).toBeInTheDocument();
    expect(screen.getAllByText('lun').length).toBeGreaterThan(0);
  });

  it('affiche l’insight vide quand aucune journée n’est active', () => {
    render(<ActivityHeatmap data={[]} days={7} endDate="2026-12-27" />);
    expect(screen.getByText('No active days in this range')).toBeInTheDocument();
  });
});
