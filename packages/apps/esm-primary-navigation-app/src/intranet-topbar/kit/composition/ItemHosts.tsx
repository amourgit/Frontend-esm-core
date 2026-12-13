import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ExtensionSlot, type AssignedExtension } from '@egen-civitas/esm-framework';
import { useTopBarUi } from '../context';
import type { TopBarExtension } from '../extensions';
import { TOPBAR_SLOT } from '../regions';
import styles from './composition.module.css';

// Chaque option est montée UNE fois, dans un nœud DOM stable ; la réorganisation ne fait que déplacer ce nœud.
// Une extension n'est donc ni démontée ni rechargée quand l'utilisateur la change de région ou de niveau.

export type Hosts = Map<string, HTMLDivElement>;

export function hostFor(hosts: Hosts, id: string): HTMLDivElement {
  let node = hosts.get(id);
  if (!node) {
    node = document.createElement('div');
    node.className = styles.host;
    hosts.set(id, node);
  }
  return node;
}

/** Emplacement d'une option dans l'arbre : y accroche son nœud stable. */
export const ItemAnchor: React.FC<React.HTMLAttributes<HTMLDivElement> & { hosts: Hosts; itemId: string }> = ({
  hosts,
  itemId,
  ...props
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = hostFor(hosts, itemId);
    if (ref.current && node.parentElement !== ref.current) ref.current.appendChild(node);
  });
  return <div ref={ref} {...props} />;
};

const Item: React.FC<{ extension: TopBarExtension; level: string; hosts: Hosts }> = ({ extension, level, hosts }) => {
  const ui = useTopBarUi();
  const { id } = extension;
  const select = useCallback((all: AssignedExtension[]) => all.filter((e) => e.id === id), [id]);
  // `state` stable : un nouvel objet à chaque rendu relancerait `updateExtensionSlotState` en boucle.
  const state = React.useMemo(() => ({ ...ui, level }), [ui, level]);
  return createPortal(
    <ExtensionSlot name={TOPBAR_SLOT} state={state} select={select} className="egen-tb-slot" />,
    hostFor(hosts, id),
  );
};

export const ItemHosts: React.FC<{
  hosts: Hosts;
  entries: ReadonlyArray<{ extension: TopBarExtension; level: string }>;
}> = ({ hosts, entries }) => (
  <>
    {entries.map(({ extension, level }) => (
      <Item key={extension.id} extension={extension} level={level} hosts={hosts} />
    ))}
  </>
);
