import React, { useMemo } from 'react';
import { SphereImageGrid, type SphereImage } from '@egen/ui-kit';
import type { DirectoryEmployee } from '../data/directory-data';

export interface FicheSphereProps {
  employees: DirectoryEmployee[];
  onSelectEmployee?: (personId: string) => void;
}

/**
 * Sphère des personnels de la fiche : chaque photo est un membre de
 * l'annuaire. Le clic est délégué au consommateur (`onSelectEmployee`) —
 * ici, ouvrir la fiche de la personne choisie.
 */
export function FicheSphere({ employees, onSelectEmployee }: FicheSphereProps) {
  const images = useMemo<SphereImage[]>(
    () =>
      employees
        .filter((employee) => employee.avatar)
        .map((employee) => ({
          id: employee.id,
          src: employee.avatar,
          alt: employee.fullName,
          title: employee.fullName,
          description: employee.role,
        })),
    [employees],
  );

  if (!images.length) return null;

  return (
    <SphereImageGrid
      images={images}
      containerSize={300}
      sphereRadius={140}
      baseImageScale={0.2}
      autoRotate
      autoRotateSpeed={0.2}
      className="mx-auto"
      onImageClick={(image) => onSelectEmployee?.(image.id)}
    />
  );
}
