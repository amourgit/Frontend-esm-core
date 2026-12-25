import { render, screen, fireEvent } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { describe, expect, it, vi } from 'vitest';
import { UserAvatars } from './user-avatars.component';
import type { UserAvatarItem } from './user-avatars.types';

// happy-dom annule les animations WAAPI avec une promesse rejetée : elles sont sautées en test.
MotionGlobalConfig.skipAnimations = true;

const users: UserAvatarItem[] = [
  { id: 1, name: 'Awa Ndiaye', image: 'https://example.com/awa.png' },
  { id: 2, name: 'Brice Obame' },
  { id: 3, name: 'Chloe Mbala' },
];

describe('UserAvatars', () => {
  it('affiche un avatar par utilisateur avec son nom accessible', () => {
    render(<UserAvatars users={users} />);
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(screen.getByLabelText('Awa Ndiaye')).toBeInTheDocument();
  });

  it('affiche la bulle +X quand le nombre dépasse maxVisible', () => {
    render(<UserAvatars users={users} maxVisible={2} />);
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('n’affiche pas de bulle quand tout est visible', () => {
    render(<UserAvatars users={users} maxVisible={3} />);
    expect(screen.queryByText('+1')).not.toBeInTheDocument();
  });

  it('utilise les initiales quand aucune image n’est fournie', () => {
    render(<UserAvatars users={[{ id: 1, name: 'Awa Ndiaye' }]} />);
    expect(screen.getByText('AN')).toBeInTheDocument();
  });

  it('appelle onUserClick au clic et au clavier', () => {
    const onUserClick = vi.fn();
    render(<UserAvatars users={users} onUserClick={onUserClick} />);
    const first = screen.getByLabelText('Awa Ndiaye');
    fireEvent.click(first);
    expect(onUserClick).toHaveBeenCalledWith(users[0]);
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(onUserClick).toHaveBeenCalledTimes(2);
  });

  it('rend une liste vide sans erreur', () => {
    render(<UserAvatars users={[]} />);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });
});
