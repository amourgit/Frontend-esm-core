export interface Position3D {
  x: number;
  y: number;
  z: number;
}

export interface SphericalPosition {
  theta: number; // Azimuth angle in degrees
  phi: number; // Polar angle in degrees
  radius: number; // Distance from center
}

export interface WorldPosition extends Position3D {
  scale: number;
  zIndex: number;
  isVisible: boolean;
  fadeOpacity: number;
  originalIndex: number;
}

export interface SphereImage {
  id: string;
  src: string;
  alt: string;
  title?: string;
  description?: string;
}

export interface SphereImageGridProps {
  images?: SphereImage[];
  containerSize?: number;
  sphereRadius?: number;
  dragSensitivity?: number;
  momentumDecay?: number;
  maxRotationSpeed?: number;
  baseImageScale?: number; // fraction du containerSize ; ajustée auto selon images.length (loi 1/√n bornée)
  hoverScale?: number;
  perspective?: number;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  className?: string;
  /**
   * Contrôlé par le consommateur : appelé au clic sur une image de la sphère
   * (avec son index). Quand il est fourni, la visionneuse intégrée ne s'ouvre
   * pas — le consommateur décide de l'action (modal propre, navigation,
   * changement d'état…) avec ses propres cycles et états. Sans lui, le
   * comportement d'origine est conservé : la visionneuse intégrée s'affiche.
   */
  onImageClick?: (image: SphereImage, index: number) => void;
}
