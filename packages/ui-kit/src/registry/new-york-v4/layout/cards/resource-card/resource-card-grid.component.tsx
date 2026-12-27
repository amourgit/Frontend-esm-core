/** @category ResourceCard */
import React, { forwardRef } from 'react';
import classNames from 'classnames';
import styles from './resource-card.module.css';

/**
 * `ResourceCardGrid` — grille filetée à 4, 2 puis 1 colonne selon la largeur de son conteneur
 * (et non de la fenêtre). Chaque enfant direct est une cellule.
 */
export const ResourceCardGrid = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...rest }, ref) => (
    <div ref={ref} className={classNames(styles.root, className)} {...rest}>
      <div className={styles.grid}>{children}</div>
    </div>
  ),
);

ResourceCardGrid.displayName = 'ResourceCardGrid';
