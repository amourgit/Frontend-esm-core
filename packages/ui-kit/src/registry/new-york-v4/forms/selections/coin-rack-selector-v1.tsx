// /**
//  * CoinRackSelector — sélecteur 3D de jetons, entièrement piloté par props.
//  *
//  * Architecture (un seul fichier, des couches indépendantes) :
//  *  1. contrats publics ;
//  *  2. registres de variantes (dispositions, formes, finitions, socles, effets, mouvements, entrées, préréglages) ;
//  *     chaque prop accepte un NOM du registre ou VOTRE définition ;
//  *  3. scène 3D : ne fait qu'afficher l'état, `three` est chargé à la demande ;
//  *  4. composant React : source de vérité (élément actif), clavier, libellés, accessibilité, repli sans WebGL.
//  */
// import * as React from 'react';
// import type * as Three from 'three';
// import { cn } from '../../lib/utils';

// type ThreeModule = typeof Three;
// type Vec3 = [number, number, number];

// /* ================================================================== 1. contrats */

// export interface CoinItem<TData = unknown> {
//   id: string;
//   label: string;
//   description?: React.ReactNode;
//   /** Couleur CSS de la face (`var(--primary)` par défaut). */
//   color?: string;
//   /** SVG en texte (`currentColor` prend la couleur d'icône) ou URL d'image. */
//   icon?: string;
//   /** Image qui couvre toute la face. */
//   image?: string;
//   /** Texte gravé sur la face quand il n'y a ni icône ni image. */
//   text?: string;
//   href?: string;
//   target?: string;
//   disabled?: boolean;
//   data?: TData;
// }

// /** Pose d'un emplacement : le socle (`position`, `yaw`) puis le jeton, relatif au socle. */
// export interface CoinPose {
//   position: Vec3;
//   yaw: number;
//   item: { y: number; z: number; rotation: Vec3 };
//   scale: number;
//   visible: boolean;
// }

// export interface CoinLayoutContext {
//   /** Distance signée à l'élément actif, en emplacements (continue pendant les animations). */
//   offset: number;
//   /** 0 = au repos, 1 = mis en avant. */
//   lift: number;
//   time: number;
//   /** Hauteur de repos imposée par le socle. */
//   restY: number;
// }

// export interface CoinLayout {
//   name: string;
//   camera: { position: Vec3; target: Vec3; fov: number; fitWidth: number };
//   place(context: CoinLayoutContext): CoinPose;
// }

// export interface CoinShape {
//   name: string;
//   /** Contour de rayon 1, sens trigonométrique. */
//   outline(): Array<[number, number]>;
//   /** Largeur du cerclage, en fraction du rayon. */
//   rim?: number;
//   thickness?: number;
// }

// export interface CoinFinish {
//   name: string;
//   color: number | string;
//   metalness: number;
//   roughness: number;
//   clearcoat?: number;
//   opacity?: number;
// }

// export interface CoinBase {
//   name: string;
//   restY: number;
//   create(three: ThreeModule, color: Three.Color): Three.Object3D | null;
// }

// export interface CoinEffectInstance {
//   object: Three.Object3D;
//   update(state: { lift: number; intro: number; time: number; restY: number }): void;
// }

// export interface CoinEffect {
//   name: string;
//   create(three: ThreeModule, color: Three.Color, track: <T extends { dispose(): void }>(resource: T) => T): CoinEffectInstance;
// }

// export interface CoinMotion {
//   name: string;
//   stiffness: number;
//   damping: number;
//   liftStiffness: number;
//   liftDamping: number;
//   /** Tours complets effectués pendant la mise en avant. */
//   spin?: number;
//   /** Mouvement au repos de l'élément actif. */
//   idle?(time: number): { y?: number; rx?: number; ry?: number; rz?: number };
// }

// export interface CoinEntrance {
//   name: string;
//   duration: number;
//   /** `progress` va de 0 à 1 ; retourne un décalage à ajouter à la pose. */
//   offset(progress: number, offset: number): { y?: number; z?: number; yaw?: number; scale?: number };
// }

// export interface CoinTheme {
//   background?: string;
//   foreground?: string;
//   /** Couleur des socles. */
//   base?: string;
//   /** Couleur des faces sans `color`. */
//   face?: string;
//   /** Couleur des icônes et textes gravés. */
//   icon?: string;
//   /** Couleur des lumières ; `item` = couleur de chaque élément. */
//   glow?: string;
//   exposure?: number;
// }

// export interface CoinInteraction {
//   draggable?: boolean;
//   wheel?: boolean;
//   keyboard?: boolean;
//   hoverLift?: boolean;
//   pauseOnHover?: boolean;
//   /** Le clic sur l'élément actif le sélectionne. */
//   selectOnClick?: boolean;
//   /** Suivi de la caméra par le pointeur, de 0 à 1. */
//   parallax?: number;
// }

// export interface CoinClassNames {
//   root?: string;
//   header?: string;
//   title?: string;
//   label?: string;
//   description?: string;
//   stage?: string;
//   arrows?: string;
//   arrow?: string;
//   dots?: string;
//   dot?: string;
//   footer?: string;
// }

// export interface CoinMessages {
//   list: string;
//   previous: string;
//   next: string;
//   goTo(label: string): string;
// }

// export interface CoinRackHandle {
//   next(): void;
//   previous(): void;
//   select(id: string): void;
// }

// export interface CoinVariantProps {
//   layout?: keyof typeof coinLayouts | CoinLayout;
//   shape?: keyof typeof coinShapes | CoinShape;
//   finish?: keyof typeof coinFinishes | CoinFinish;
//   base?: keyof typeof coinBases | CoinBase;
//   effects?: Array<keyof typeof coinEffects | CoinEffect>;
//   motion?: keyof typeof coinMotions | CoinMotion;
//   entrance?: keyof typeof coinEntrances | CoinEntrance;
// }

// export interface CoinRackSelectorProps<TData = unknown>
//   extends CoinVariantProps,
//     Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'> {
//   items: Array<CoinItem<TData>>;
//   /** Jeu de variantes prêt à l'emploi ; les props explicites priment. */
//   preset?: keyof typeof coinPresets;
//   activeId?: string;
//   defaultActiveId?: string;
//   onActiveChange?: (item: CoinItem<TData>, index: number) => void;
//   onSelect?: (item: CoinItem<TData>, index: number) => void;
//   onHoverChange?: (item: CoinItem<TData> | null) => void;
//   autoPlay?: boolean;
//   interval?: number;
//   loop?: boolean;
//   interaction?: CoinInteraction;
//   theme?: CoinTheme;
//   classNames?: CoinClassNames;
//   messages?: Partial<CoinMessages>;
//   title?: React.ReactNode;
//   header?: React.ReactNode;
//   footer?: React.ReactNode;
//   showLabel?: boolean;
//   labelPlacement?: 'top' | 'bottom';
//   showArrows?: boolean;
//   showDots?: boolean;
//   /** Remplace le contenu de la pastille de l'élément actif. */
//   renderLabel?: (item: CoinItem<TData>, index: number) => React.ReactNode;
//   /** `high` : ombres et densité 2 ; `low` : sans ombres, densité 1. */
//   quality?: 'high' | 'low';
//   size?: number;
// }

// /* ================================================================== 2. registres */

// const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max);
// const mod = (n: number, m: number) => ((n % m) + m) % m;
// const wrapCentered = (value: number, m: number) => mod(value + m / 2, m) - m / 2;
// const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// const pose = (partial: Partial<CoinPose>, context: CoinLayoutContext): CoinPose => ({
//   position: [0, 0, 0],
//   yaw: 0,
//   item: { y: context.restY, z: 0, rotation: [0, 0, 0] },
//   scale: 1,
//   visible: true,
//   ...partial,
// });

// export const coinLayouts = {
//   /** Jetons de profil dans leurs fentes ; l'actif sort et fait face. */
//   rack: {
//     name: 'rack',
//     camera: { position: [1.6, 3.3, 18.5], target: [0.3, 2.05, 0], fov: 24, fitWidth: 6.4 },
//     place: (c) =>
//       pose(
//         {
//           position: [c.offset * 1.2, 0, 0],
//           item: { y: c.restY + 1.32 * c.lift, z: 0.8 * c.lift, rotation: [0, mix(1.01, 0.23, c.lift), 0] },
//           scale: 1 + 0.09 * c.lift,
//           visible: Math.abs(c.offset) < 14,
//         },
//         c,
//       ),
//   },
//   line: {
//     name: 'line',
//     camera: { position: [0, 2.6, 17], target: [0, 1.4, 0], fov: 26, fitWidth: 8 },
//     place: (c) =>
//       pose(
//         {
//           position: [c.offset * 2.25, 0, 0],
//           item: { y: c.restY + 0.55 * c.lift, z: c.lift, rotation: [0, 0, 0] },
//           scale: 0.82 + 0.36 * c.lift,
//           visible: Math.abs(c.offset) < 8,
//         },
//         c,
//       ),
//   },
//   arc: {
//     name: 'arc',
//     camera: { position: [0, 2.4, 17], target: [0, 1.2, 0], fov: 28, fitWidth: 9 },
//     place: (c) => {
//       const angle = c.offset * 0.27;
//       return pose(
//         {
//           position: [Math.sin(angle) * 8.4, (Math.cos(angle) - 1) * 8.4, 0],
//           item: { y: c.restY + 0.6 * c.lift, z: 1.2 * c.lift, rotation: [0, 0, -angle * (1 - c.lift)] },
//           scale: 0.9 + 0.3 * c.lift,
//           visible: Math.abs(angle) < 1.2,
//         },
//         c,
//       );
//     },
//   },
//   /** Anneau horizontal. */
//   carousel: {
//     name: 'carousel',
//     camera: { position: [0, 4.2, 17], target: [0, 1, -1.5], fov: 28, fitWidth: 9 },
//     place: (c) => {
//       const angle = c.offset * 0.55;
//       return pose(
//         {
//           position: [Math.sin(angle) * 5, 0, (Math.cos(angle) - 1) * 5],
//           yaw: angle,
//           item: { y: c.restY + 0.7 * c.lift, z: 0.7 * c.lift, rotation: [0, 0, 0] },
//           scale: 1 + 0.18 * c.lift,
//           visible: Math.abs(angle) < 2.5,
//         },
//         c,
//       );
//     },
//   },
//   coverflow: {
//     name: 'coverflow',
//     camera: { position: [0, 2.2, 16], target: [0, 1.2, 0], fov: 28, fitWidth: 8 },
//     place: (c) => {
//       const near = clamp(c.offset, -1, 1);
//       const far = c.offset - near;
//       return pose(
//         {
//           position: [near * 2.1 + far * 0.75, 0, -Math.abs(near) * 1.6],
//           item: { y: c.restY + 0.15 * c.lift, z: 0.6 * c.lift, rotation: [0, -near * 1.05, 0] },
//           scale: 1 + 0.25 * c.lift,
//           visible: Math.abs(c.offset) < 8,
//         },
//         c,
//       );
//     },
//   },
//   wave: {
//     name: 'wave',
//     camera: { position: [0, 3, 18], target: [0, 1.6, 0], fov: 26, fitWidth: 9 },
//     place: (c) =>
//       pose(
//         {
//           position: [c.offset * 1.8, Math.sin(c.offset * 0.8 - c.time * 1.6) * 0.35 * (1 - c.lift), 0],
//           item: { y: c.restY + 0.9 * c.lift, z: c.lift, rotation: [0, c.offset * 0.08 * (1 - c.lift), 0] },
//           scale: 0.85 + 0.35 * c.lift,
//           visible: Math.abs(c.offset) < 9,
//         },
//         c,
//       ),
//   },
//   helix: {
//     name: 'helix',
//     camera: { position: [0, 3, 19], target: [0, 1.4, -2], fov: 30, fitWidth: 8 },
//     place: (c) => {
//       const angle = c.offset * 0.75;
//       return pose(
//         {
//           position: [Math.sin(angle) * 3.4, c.offset * 0.42, (Math.cos(angle) - 1) * 3.4],
//           yaw: angle,
//           item: { y: c.restY, z: c.lift, rotation: [0, 0, 0] },
//           scale: 0.85 + 0.35 * c.lift,
//           visible: Math.abs(c.offset) < 7,
//         },
//         c,
//       );
//     },
//   },
//   stack: {
//     name: 'stack',
//     camera: { position: [2.5, 3, 14], target: [0, 1.3, -1], fov: 28, fitWidth: 5.5 },
//     place: (c) =>
//       pose(
//         {
//           position: [c.offset * 0.55, Math.abs(c.offset) * 0.14, -Math.abs(c.offset) * 0.9],
//           item: { y: c.restY + 0.25 * c.lift, z: 1.1 * c.lift, rotation: [0, -0.18 * (1 - c.lift), 0] },
//           scale: 1 + 0.12 * c.lift,
//           visible: Math.abs(c.offset) < 6,
//         },
//         c,
//       ),
//   },
// } satisfies Record<string, CoinLayout>;

// const polygon = (sides: number, rotation = 0, roundness = 2): Array<[number, number]> =>
//   Array.from({ length: sides }, (_, i) => {
//     const angle = rotation + (i / sides) * Math.PI * 2;
//     const cos = Math.cos(angle);
//     const sin = Math.sin(angle);
//     const power = 2 / roundness;
//     return [Math.sign(cos) * Math.abs(cos) ** power, Math.sign(sin) * Math.abs(sin) ** power];
//   });

// export const coinShapes = {
//   coin: { name: 'coin', outline: () => polygon(96) },
//   squircle: { name: 'squircle', outline: () => polygon(96, 0, 4.5) },
//   hexagon: { name: 'hexagon', outline: () => polygon(6, Math.PI / 2) },
//   octagon: { name: 'octagon', outline: () => polygon(8, Math.PI / 8) },
//   diamond: { name: 'diamond', outline: () => polygon(4, Math.PI / 2) },
// } satisfies Record<string, CoinShape>;

// export const coinFinishes = {
//   chrome: { name: 'chrome', color: 0xf2f3f5, metalness: 1, roughness: 0.07 },
//   gold: { name: 'gold', color: 0xffc65c, metalness: 1, roughness: 0.18 },
//   bronze: { name: 'bronze', color: 0xc9834a, metalness: 1, roughness: 0.3 },
//   graphite: { name: 'graphite', color: 0x3a3d44, metalness: 0.85, roughness: 0.32 },
//   ceramic: { name: 'ceramic', color: 0xf7f5f0, metalness: 0.05, roughness: 0.22, clearcoat: 1 },
//   glass: { name: 'glass', color: 0xdfefff, metalness: 0.2, roughness: 0.04, clearcoat: 1, opacity: 0.45 },
// } satisfies Record<string, CoinFinish>;

// const COIN_RADIUS = 0.95;

// const standard = (three: ThreeModule, color: Three.Color) =>
//   new three.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.42 });

// const receiving = <T extends Three.Mesh>(mesh: T, y: number): T => {
//   mesh.position.y = y;
//   mesh.receiveShadow = true;
//   return mesh;
// };

// export const coinBases = {
//   slots: {
//     name: 'slots',
//     restY: COIN_RADIUS - 0.36,
//     create: (three, color) =>
//       receiving(new three.Mesh(new three.BoxGeometry(1.165, 9, 1.85), standard(three, color)), -4.5),
//   },
//   pedestals: {
//     name: 'pedestals',
//     restY: COIN_RADIUS + 0.05,
//     create: (three, color) =>
//       receiving(new three.Mesh(new three.CylinderGeometry(0.72, 0.84, 6, 48), standard(three, color)), -3),
//   },
//   discs: {
//     name: 'discs',
//     restY: COIN_RADIUS + 0.2,
//     create: (three, color) =>
//       receiving(new three.Mesh(new three.CylinderGeometry(0.9, 0.9, 0.1, 64), standard(three, color)), -0.05),
//   },
//   floor: {
//     name: 'floor',
//     restY: COIN_RADIUS,
//     create: (three, color) =>
//       receiving(new three.Mesh(new three.BoxGeometry(2.3, 0.04, 2.6), standard(three, color)), -0.02),
//   },
//   none: { name: 'none', restY: COIN_RADIUS, create: () => null },
// } satisfies Record<string, CoinBase>;

// /** Halo radial généré : aucune image externe. */
// function glowTexture(three: ThreeModule) {
//   const canvas = document.createElement('canvas');
//   canvas.width = canvas.height = 128;
//   const context = canvas.getContext('2d')!;
//   const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
//   gradient.addColorStop(0, 'white');
//   gradient.addColorStop(0.3, 'rgba(255,255,255,0.45)');
//   gradient.addColorStop(1, 'rgba(255,255,255,0)');
//   context.fillStyle = gradient;
//   context.fillRect(0, 0, 128, 128);
//   return new three.CanvasTexture(canvas);
// }

// const additive = (three: ThreeModule) => ({
//   blending: three.AdditiveBlending,
//   transparent: true,
//   depthWrite: false,
//   toneMapped: false,
//   opacity: 0,
// });

// export const coinEffects = {
//   /** Lumière qui sort du socle. */
//   neon: {
//     name: 'neon',
//     create: (three, color, track) => {
//       const material = track(
//         new three.MeshBasicMaterial({
//           ...additive(three),
//           color,
//           map: track(glowTexture(three)),
//           side: three.DoubleSide,
//         }),
//       );
//       const geometry = track(new three.PlaneGeometry(1, 1));
//       geometry.translate(0, 0.25, 0);
//       const beam = new three.Mesh(geometry, material);
//       return {
//         object: beam,
//         update: ({ lift, intro, time }) => {
//           material.opacity = (0.18 + 0.6 * lift) * intro * (0.94 + 0.06 * Math.sin(time * 3));
//           beam.scale.set(2.1, 1 + 3.4 * lift, 1);
//         },
//       };
//     },
//   },
//   aura: {
//     name: 'aura',
//     create: (three, color, track) => {
//       const material = track(new three.SpriteMaterial({ ...additive(three), color, map: track(glowTexture(three)) }));
//       const sprite = new three.Sprite(material);
//       sprite.scale.set(4.2, 4.2, 1);
//       return {
//         object: sprite,
//         update: ({ lift, intro, restY }) => {
//           material.opacity = 0.55 * lift * intro;
//           sprite.position.set(0, restY + 0.8 * lift, -0.6);
//         },
//       };
//     },
//   },
//   ring: {
//     name: 'ring',
//     create: (three, color, track) => {
//       const material = track(new three.MeshBasicMaterial({ ...additive(three), color }));
//       const geometry = track(new three.TorusGeometry(1.05, 0.035, 12, 96));
//       geometry.rotateX(Math.PI / 2);
//       const ring = new three.Mesh(geometry, material);
//       ring.position.y = 0.06;
//       return {
//         object: ring,
//         update: ({ lift, intro, time }) => {
//           material.opacity = lift * intro;
//           ring.scale.setScalar(0.85 + 0.2 * lift + 0.03 * Math.sin(time * 2.4));
//         },
//       };
//     },
//   },
//   spotlight: {
//     name: 'spotlight',
//     create: (three, color, track) => {
//       const material = track(new three.MeshBasicMaterial({ ...additive(three), color, side: three.DoubleSide }));
//       const cone = new three.Mesh(track(new three.ConeGeometry(1.5, 6, 40, 1, true)), material);
//       cone.position.y = 3;
//       return { object: cone, update: ({ lift, intro }) => void (material.opacity = 0.09 * lift * intro) };
//     },
//   },
//   particles: {
//     name: 'particles',
//     create: (three, color, track) => {
//       const total = 36;
//       const seeds = Array.from({ length: total }, (_, i) => [(i * 0.618) % 1, (i * 0.414) % 1, (i * 0.732) % 1]);
//       const positions = new Float32Array(total * 3);
//       const geometry = track(new three.BufferGeometry());
//       geometry.setAttribute('position', new three.BufferAttribute(positions, 3));
//       const material = track(new three.PointsMaterial({ ...additive(three), color, size: 0.09 }));
//       return {
//         object: new three.Points(geometry, material),
//         update: ({ lift, intro, time }) => {
//           material.opacity = lift * intro;
//           if (lift < 0.02) return;
//           seeds.forEach(([a, b, s], i) => {
//             positions[i * 3] = (a - 0.5) * 2.4;
//             positions[i * 3 + 1] = ((b + time * (0.08 + s * 0.14)) % 1) * 3.6;
//             positions[i * 3 + 2] = (s - 0.5) * 1.6;
//           });
//           geometry.attributes.position.needsUpdate = true;
//         },
//       };
//     },
//   },
// } satisfies Record<string, CoinEffect>;

// const breathing = (time: number) => ({
//   y: Math.sin(time * 1.4) * 0.035,
//   ry: Math.sin(time * 0.9) * 0.06,
//   rx: Math.sin(time * 1.1 + 1) * 0.02,
// });

// export const coinMotions = {
//   spring: { name: 'spring', stiffness: 62, damping: 15.5, liftStiffness: 95, liftDamping: 13, idle: breathing },
//   smooth: { name: 'smooth', stiffness: 40, damping: 13, liftStiffness: 45, liftDamping: 14, idle: breathing },
//   bouncy: { name: 'bouncy', stiffness: 80, damping: 11, liftStiffness: 140, liftDamping: 9, idle: breathing },
//   snappy: { name: 'snappy', stiffness: 220, damping: 30, liftStiffness: 260, liftDamping: 30 },
//   flip: { name: 'flip', stiffness: 60, damping: 15, liftStiffness: 40, liftDamping: 11, spin: 1, idle: breathing },
//   float: {
//     name: 'float',
//     stiffness: 45,
//     damping: 14,
//     liftStiffness: 60,
//     liftDamping: 14,
//     idle: (t) => ({ y: Math.sin(t * 1.7) * 0.18, rz: Math.sin(t * 1.1) * 0.06, ry: Math.sin(t * 0.7) * 0.35 }),
//   },
// } satisfies Record<string, CoinMotion>;

// export const coinEntrances = {
//   rise: { name: 'rise', duration: 900, offset: (p) => ({ y: -(1 - p) * 3 }) },
//   drop: { name: 'drop', duration: 1000, offset: (p, o) => ({ y: (1 - p) * (5 + Math.abs(o) * 0.6) }) },
//   fan: { name: 'fan', duration: 1100, offset: (p, o) => ({ yaw: (1 - p) * o * 0.4, z: -(1 - p) * 4 }) },
//   zoom: { name: 'zoom', duration: 700, offset: (p) => ({ scale: -(1 - p) * 0.9 }) },
//   none: { name: 'none', duration: 0, offset: () => ({}) },
// } satisfies Record<string, CoinEntrance>;

// export const coinPresets = {
//   rack: {
//     layout: 'rack',
//     shape: 'coin',
//     finish: 'chrome',
//     base: 'slots',
//     effects: ['neon'],
//     motion: 'spring',
//     entrance: 'rise',
//   },
//   showroom: {
//     layout: 'coverflow',
//     shape: 'squircle',
//     finish: 'graphite',
//     base: 'floor',
//     effects: ['aura'],
//     motion: 'smooth',
//     entrance: 'fan',
//   },
//   orbit: {
//     layout: 'carousel',
//     shape: 'coin',
//     finish: 'gold',
//     base: 'discs',
//     effects: ['ring', 'particles'],
//     motion: 'flip',
//     entrance: 'zoom',
//   },
//   podium: {
//     layout: 'line',
//     shape: 'hexagon',
//     finish: 'bronze',
//     base: 'pedestals',
//     effects: ['spotlight'],
//     motion: 'bouncy',
//     entrance: 'drop',
//   },
//   levitation: {
//     layout: 'wave',
//     shape: 'octagon',
//     finish: 'glass',
//     base: 'none',
//     effects: ['aura'],
//     motion: 'float',
//     entrance: 'zoom',
//   },
//   minimal: {
//     layout: 'line',
//     shape: 'coin',
//     finish: 'ceramic',
//     base: 'none',
//     effects: [],
//     motion: 'snappy',
//     entrance: 'none',
//   },
// } satisfies Record<string, Required<CoinVariantProps>>;

// export interface ResolvedCoinVariant {
//   layout: CoinLayout;
//   shape: CoinShape;
//   finish: CoinFinish;
//   base: CoinBase;
//   effects: CoinEffect[];
//   motion: CoinMotion;
//   entrance: CoinEntrance;
// }

// const fromRegistry = <T,>(registry: Record<string, T>, value: string | T): T =>
//   typeof value === 'string' ? registry[value] : value;

// /** Préréglage, puis surcharges explicites ; les noms sont remplacés par leurs définitions. */
// export function resolveCoinVariant(
//   preset: keyof typeof coinPresets = 'rack',
//   props: CoinVariantProps = {},
// ): ResolvedCoinVariant {
//   const chosen: Required<CoinVariantProps> = { ...coinPresets[preset] };
//   for (const key of Object.keys(chosen) as Array<keyof CoinVariantProps>) {
//     if (props[key] !== undefined) Object.assign(chosen, { [key]: props[key] });
//   }
//   return {
//     layout: fromRegistry<CoinLayout>(coinLayouts, chosen.layout),
//     shape: fromRegistry<CoinShape>(coinShapes, chosen.shape),
//     finish: fromRegistry<CoinFinish>(coinFinishes, chosen.finish),
//     base: fromRegistry<CoinBase>(coinBases, chosen.base),
//     effects: chosen.effects.map((effect) => fromRegistry<CoinEffect>(coinEffects, effect)),
//     motion: fromRegistry<CoinMotion>(coinMotions, chosen.motion),
//     entrance: fromRegistry<CoinEntrance>(coinEntrances, chosen.entrance),
//   };
// }

// const defaultTheme: Required<CoinTheme> = {
//   background: 'var(--background)',
//   foreground: 'var(--foreground)',
//   base: 'var(--muted-foreground)',
//   face: 'var(--primary)',
//   icon: 'var(--primary-foreground)',
//   glow: 'item',
//   exposure: 1,
// };

// const defaultMessages: CoinMessages = {
//   list: 'Options',
//   previous: 'Précédent',
//   next: 'Suivant',
//   goTo: (label) => `Afficher ${label}`,
// };

// /* ================================================================== 3. scène 3D */

// /** Convertit toute couleur CSS (variables, oklch…) en `rgb()` lisible par three. */
// function resolveColor(host: HTMLElement, value: string): string {
//   const probe = document.createElement('span');
//   probe.style.color = value;
//   host.appendChild(probe);
//   const computed = getComputedStyle(probe).color || value;
//   probe.remove();
//   const context = document.createElement('canvas').getContext('2d');
//   if (!context) return computed;
//   context.fillStyle = computed;
//   context.fillRect(0, 0, 1, 1);
//   const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
//   return `rgb(${r}, ${g}, ${b})`;
// }

// function iconSource(icon: string, color: string) {
//   const trimmed = icon.trim();
//   if (!trimmed.startsWith('<svg')) return trimmed;
//   let svg = trimmed.replace(/currentColor/g, color);
//   const open = svg.slice(0, svg.indexOf('>'));
//   if (!/xmlns=/.test(open)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
//   if (!/\swidth=/.test(open)) svg = svg.replace('<svg', '<svg width="256" height="256"');
//   return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
// }

// function faceTexture(three: ThreeModule, item: CoinItem, color: string, ink: string, anisotropy: number) {
//   const size = 512;
//   const canvas = document.createElement('canvas');
//   canvas.width = canvas.height = size;
//   const context = canvas.getContext('2d')!;
//   const texture = new three.CanvasTexture(canvas);
//   texture.colorSpace = three.SRGBColorSpace;
//   texture.anisotropy = anisotropy;

//   const paint = (image?: HTMLImageElement) => {
//     context.fillStyle = color;
//     context.fillRect(0, 0, size, size);
//     const shade = context.createRadialGradient(size * 0.36, size * 0.28, 20, size / 2, size / 2, size * 0.74);
//     shade.addColorStop(0, 'rgba(255,255,255,0.2)');
//     shade.addColorStop(0.55, 'rgba(255,255,255,0)');
//     shade.addColorStop(1, 'rgba(0,0,0,0.3)');
//     context.fillStyle = shade;
//     context.fillRect(0, 0, size, size);
//     if (image) {
//       const side = item.image ? size : size * 0.5;
//       context.drawImage(image, (size - side) / 2, (size - side) / 2, side, side);
//     } else if (item.text) {
//       context.fillStyle = ink;
//       context.font = `600 ${size * 0.3}px system-ui, sans-serif`;
//       context.textAlign = 'center';
//       context.textBaseline = 'middle';
//       context.fillText(item.text, size / 2, size / 2, size * 0.7);
//     }
//     texture.needsUpdate = true;
//   };

//   paint();
//   const source = item.image ?? (item.icon ? iconSource(item.icon, ink) : undefined);
//   if (source) {
//     const image = new Image();
//     image.crossOrigin = 'anonymous';
//     image.onload = () => paint(image);
//     image.src = source;
//   }
//   return texture;
// }

// /** Éclairage de studio procédural (aucun fichier HDR). */
// function studioEnvironment(three: ThreeModule, renderer: Three.WebGLRenderer) {
//   const generator = new three.PMREMGenerator(renderer);
//   const room = new three.Scene();
//   room.background = new three.Color(0x17181b);
//   const disposables: Array<{ dispose(): void }> = [];
//   const panels: Array<[number, number, number, Vec3]> = [
//     [24, 14, 6.5, [0, 14, 2]],
//     [3, 16, 11, [-14, 3, 6]],
//     [3, 16, 8, [14, 4, 5]],
//     [8, 6, 4.2, [8, 9, 16]],
//     [26, 8, 2.4, [0, 7, -15]],
//   ];
//   for (const [width, height, power, position] of panels) {
//     const geometry = new three.PlaneGeometry(width, height);
//     const material = new three.MeshBasicMaterial({ side: three.DoubleSide });
//     material.color.setScalar(power);
//     const panel = new three.Mesh(geometry, material);
//     panel.position.set(...position);
//     panel.lookAt(0, 0, 0);
//     room.add(panel);
//     disposables.push(geometry, material);
//   }
//   const target = generator.fromScene(room, 0.035);
//   disposables.forEach((entry) => entry.dispose());
//   generator.dispose();
//   return target;
// }

// interface SceneState {
//   active: number;
//   variant: ResolvedCoinVariant;
//   loop: boolean;
//   size: number;
//   interaction: Required<CoinInteraction>;
// }

// interface SceneOptions {
//   three: ThreeModule;
//   mount: HTMLElement;
//   items: CoinItem[];
//   theme: Required<CoinTheme>;
//   quality: 'high' | 'low';
//   read(): SceneState;
//   request(index: number): void;
//   activate(index: number): void;
//   hover(index: number | null): void;
// }

// /** Construit la scène et retourne sa fonction de libération. Lève si WebGL est indisponible. */
// function createCoinScene(options: SceneOptions): () => void {
//   const { three, mount, items, theme, read } = options;
//   const high = options.quality === 'high';
//   const renderer = new three.WebGLRenderer({ antialias: true, alpha: true });
//   renderer.setPixelRatio(high ? Math.min(window.devicePixelRatio || 1, 2) : 1);
//   renderer.toneMapping = three.NeutralToneMapping;
//   renderer.toneMappingExposure = theme.exposure;
//   renderer.shadowMap.enabled = high;
//   const canvas = renderer.domElement;
//   canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
//   mount.appendChild(canvas);

//   const resources: Array<{ dispose(): void }> = [];
//   const track = <T extends { dispose(): void }>(resource: T) => {
//     resources.push(resource);
//     return resource;
//   };
//   const color = (value: string) => new three.Color(resolveColor(mount, value));
//   const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');

//   const scene = new three.Scene();
//   const environment = track(studioEnvironment(three, renderer));
//   scene.environment = environment.texture;
//   const camera = new three.PerspectiveCamera(24, 1, 0.1, 100);
//   const sun = new three.DirectionalLight(0xffffff, 2.4);
//   sun.position.set(-3.5, 9, 6);
//   sun.castShadow = true;
//   sun.shadow.mapSize.set(1024, 1024);
//   Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -6 });
//   scene.add(sun);

//   const { variant } = read();
//   const { shape, finish, base, effects } = variant;
//   const rimWidth = shape.rim ?? 0.24;
//   const thickness = shape.thickness ?? 0.34;
//   const outline = (radius: number) => shape.outline().map(([x, y]) => new three.Vector2(x * radius, y * radius));
//   const inner = COIN_RADIUS * (1 - rimWidth);
//   const rimShape = new three.Shape(outline(COIN_RADIUS - 0.04));
//   rimShape.holes.push(new three.Path(outline(inner + 0.04)));
//   const rimGeometry = track(
//     new three.ExtrudeGeometry(rimShape, {
//       depth: thickness - 0.08,
//       bevelSize: 0.04,
//       bevelThickness: 0.04,
//       bevelSegments: 4,
//       curveSegments: 12,
//     }),
//   );
//   rimGeometry.translate(0, 0, -(thickness - 0.08) / 2);
//   const faceGeometry = track(new three.ShapeGeometry(new three.Shape(outline(inner + 0.05))));
//   const uv = faceGeometry.attributes.uv;
//   for (let i = 0; i < uv.count; i++) {
//     uv.setXY(i, uv.getX(i) / (2 * inner) + 0.5, uv.getY(i) / (2 * inner) + 0.5);
//   }

//   const rimMaterial = track(
//     new three.MeshPhysicalMaterial({
//       color: typeof finish.color === 'string' ? color(finish.color) : finish.color,
//       metalness: finish.metalness,
//       roughness: finish.roughness,
//       clearcoat: finish.clearcoat ?? 0,
//       opacity: finish.opacity ?? 1,
//       transparent: (finish.opacity ?? 1) < 1,
//     }),
//   );
//   const ink = resolveColor(mount, theme.icon);
//   const anisotropy = renderer.capabilities.getMaxAnisotropy();
//   const faceColors = items.map((item) => resolveColor(mount, item.color ?? theme.face));
//   const faces = items.map((item, i) => {
//     const map = track(faceTexture(three, item, faceColors[i], ink, anisotropy));
//     return track(
//       new three.MeshPhysicalMaterial({
//         map,
//         emissiveMap: map,
//         emissive: 0xffffff,
//         emissiveIntensity: 0.14,
//         roughness: 0.34,
//         metalness: 0.2,
//         clearcoat: 1,
//       }),
//     );
//   });
//   const baseColor = color(theme.base);
//   const template = base.create(three, baseColor);
//   template?.traverse((object) => {
//     const mesh = object as Three.Mesh;
//     if (mesh.geometry) track(mesh.geometry);
//     if (mesh.material) [mesh.material].flat().forEach((material) => track(material));
//   });

//   const count = items.length;
//   const slots = read().loop ? count * Math.ceil(30 / count) : count;
//   const hitTargets: Three.Object3D[] = [];
//   const nodes = Array.from({ length: slots }, (_, slot) => {
//     const index = slot % count;
//     const stand = new three.Group();
//     if (template) stand.add(template.clone());
//     const coin = new three.Group();
//     const rim = new three.Mesh(rimGeometry, rimMaterial);
//     rim.castShadow = true;
//     const front = new three.Mesh(faceGeometry, faces[index]);
//     front.position.z = thickness / 2 - 0.03;
//     const back = new three.Mesh(faceGeometry, faces[index]);
//     back.position.z = -front.position.z;
//     back.rotation.y = Math.PI;
//     coin.add(rim, front, back);
//     coin.traverse((object) => (object.userData.slot = slot));
//     hitTargets.push(coin);
//     const glow = color(theme.glow === 'item' ? faceColors[index] : theme.glow);
//     const instances = effects.map((effect) => effect.create(three, glow, track));
//     stand.add(coin, ...instances.map((instance) => instance.object));
//     scene.add(stand);
//     return { stand, coin, instances, lift: 0, velocity: 0 };
//   });

//   let position = read().active;
//   let target = position;
//   let speed = 0;
//   let width = 1;
//   let hovered = -1;
//   let zoom = 1;
//   const pointer = new three.Vector2();
//   const smoothed = new three.Vector2();
//   const ray = new three.Raycaster();
//   let drag: { x: number; from: number; id: number; moved: boolean } | null = null;

//   const locate = (event: PointerEvent) => {
//     const rect = canvas.getBoundingClientRect();
//     return new three.Vector2(
//       ((event.clientX - rect.left) / rect.width) * 2 - 1,
//       -((event.clientY - rect.top) / rect.height) * 2 + 1,
//     );
//   };
//   const pick = (event: PointerEvent) => {
//     ray.setFromCamera(locate(event), camera);
//     const hit = ray.intersectObjects(hitTargets, true).find((entry) => entry.object.parent?.parent?.visible);
//     return hit ? (hit.object.userData.slot as number) : -1;
//   };
//   const clampIndex = (value: number) => (read().loop ? mod(value, count) : clamp(value, 0, count - 1));

//   const onDown = (event: PointerEvent) => {
//     if (event.button === 0) drag = { x: event.clientX, from: position, id: event.pointerId, moved: false };
//   };
//   const onMove = (event: PointerEvent) => {
//     pointer.copy(locate(event));
//     const { interaction } = read();
//     if (drag && drag.id === event.pointerId && interaction.draggable) {
//       const delta = event.clientX - drag.x;
//       if (!drag.moved && Math.abs(delta) > 6) {
//         drag.moved = true;
//         canvas.setPointerCapture(event.pointerId);
//       }
//       if (drag.moved) {
//         position = drag.from - delta / Math.max(width / 6, 40);
//         if (!read().loop) position = clamp(position, -0.3, count - 0.7);
//         speed = 0;
//         return;
//       }
//     }
//     if (event.pointerType !== 'mouse') return;
//     const slot = pick(event);
//     if (slot !== hovered) {
//       hovered = slot;
//       canvas.style.cursor = slot >= 0 ? 'pointer' : 'grab';
//       options.hover(slot >= 0 ? slot % count : null);
//     }
//   };
//   const onUp = (event: PointerEvent) => {
//     if (!drag || drag.id !== event.pointerId) return;
//     const moved = drag.moved;
//     drag = null;
//     if (moved) {
//       const index = clampIndex(Math.round(position));
//       target = position + (read().loop ? wrapCentered(index - mod(position, count), count) : index - position);
//       options.request(index);
//       return;
//     }
//     const slot = pick(event);
//     if (slot < 0) return;
//     if (slot % count === read().active) {
//       if (read().interaction.selectOnClick) options.activate(slot % count);
//     } else {
//       options.request(slot % count);
//     }
//   };
//   const onLeave = () => {
//     hovered = -1;
//     pointer.set(0, 0);
//     options.hover(null);
//   };
//   const onCancel = () => (drag = null);
//   let wheelAt = 0;
//   const onWheel = (event: WheelEvent) => {
//     if (!read().interaction.wheel) return;
//     event.preventDefault();
//     if (event.timeStamp - wheelAt < 220) return;
//     wheelAt = event.timeStamp;
//     options.request(clampIndex(read().active + Math.sign(event.deltaY || event.deltaX)));
//   };
//   canvas.addEventListener('pointerdown', onDown);
//   canvas.addEventListener('pointermove', onMove);
//   canvas.addEventListener('pointerup', onUp);
//   canvas.addEventListener('pointerleave', onLeave);
//   canvas.addEventListener('pointercancel', onCancel);
//   canvas.addEventListener('wheel', onWheel, { passive: false });

//   const resize = () => {
//     width = mount.clientWidth || 1;
//     const height = mount.clientHeight || 1;
//     renderer.setSize(width, height, false);
//     camera.aspect = width / height;
//     const { camera: view } = read().variant.layout;
//     camera.fov = view.fov;
//     camera.updateProjectionMatrix();
//     zoom = Math.max(
//       1,
//       view.fitWidth / (2 * Math.tan((view.fov * Math.PI) / 360) * camera.aspect) / view.position[2],
//     );
//   };
//   const resizeObserver = new ResizeObserver(resize);
//   resizeObserver.observe(mount);
//   resize();

//   let frame = 0;
//   let last = performance.now();
//   let started = -1;
//   const tick = (now: number) => {
//     frame = requestAnimationFrame(tick);
//     const delta = Math.min((now - last) / 1000, 1 / 30);
//     last = now;
//     if (started < 0) started = now;
//     const state = read();
//     const { layout, motion, entrance } = state.variant;
//     const still = reduced?.matches ?? false;
//     const time = still ? 0 : now / 1000;

//     // La cible suit l'état React par le plus court chemin.
//     if (!drag?.moved) {
//       const current = state.loop ? mod(target, count) : target;
//       const step = state.loop ? wrapCentered(state.active - current, count) : state.active - current;
//       target += step;
//       if (still) {
//         position = target;
//         speed = 0;
//       } else {
//         speed += (motion.stiffness * (target - position) - motion.damping * speed) * delta;
//         position += speed * delta;
//       }
//     }

//     const intro = still || !entrance.duration ? 1 : clamp((now - started) / entrance.duration);
//     const eased = 1 - (1 - intro) ** 3;
//     const activeSlot = mod(Math.round(target), slots);
//     nodes.forEach((node, slot) => {
//       const offset = state.loop ? wrapCentered(slot - position, slots) : slot - position;
//       const goal = slot === activeSlot ? 1 : slot === hovered && state.interaction.hoverLift ? 0.12 : 0;
//       if (still) node.lift = goal;
//       else {
//         node.velocity += (motion.liftStiffness * (goal - node.lift) - motion.liftDamping * node.velocity) * delta;
//         node.lift += node.velocity * delta;
//       }
//       const placed = layout.place({ offset, lift: node.lift, time, restY: base.restY });
//       node.stand.visible = placed.visible;
//       if (!placed.visible) return;
//       const enter = entrance.offset(eased, offset);
//       const lift = clamp(node.lift);
//       const idle = (!still && motion.idle?.(time)) || {};
//       node.stand.position.set(
//         placed.position[0],
//         placed.position[1] + (enter.y ?? 0),
//         placed.position[2] + (enter.z ?? 0),
//       );
//       node.stand.rotation.y = placed.yaw + (enter.yaw ?? 0);
//       node.coin.position.set(0, placed.item.y + (idle.y ?? 0) * lift, placed.item.z);
//       node.coin.rotation.set(
//         placed.item.rotation[0] + (idle.rx ?? 0) * lift,
//         placed.item.rotation[1] + (idle.ry ?? 0) * lift + (motion.spin ?? 0) * lift * Math.PI * 2,
//         placed.item.rotation[2] + (idle.rz ?? 0) * lift,
//       );
//       node.coin.scale.setScalar(placed.scale * state.size * Math.max(1 + (enter.scale ?? 0), 0.001));
//       node.instances.forEach((instance) =>
//         instance.update({ lift, intro: eased, time, restY: placed.item.y }),
//       );
//     });

//     const parallax = still ? 0 : state.interaction.parallax;
//     smoothed.lerp(pointer, 1 - Math.exp(-delta * 5));
//     const [x, y, z] = layout.camera.position;
//     camera.position.set(x * zoom + smoothed.x * parallax, y * zoom + smoothed.y * parallax * 0.5, z * zoom);
//     camera.lookAt(layout.camera.target[0], layout.camera.target[1], layout.camera.target[2]);
//     renderer.render(scene, camera);
//   };

//   const visibility = new IntersectionObserver(([entry]) => {
//     if (entry.isIntersecting && !frame) {
//       last = performance.now();
//       frame = requestAnimationFrame(tick);
//     } else if (!entry.isIntersecting && frame) {
//       cancelAnimationFrame(frame);
//       frame = 0;
//     }
//   });
//   visibility.observe(mount);

//   return () => {
//     cancelAnimationFrame(frame);
//     visibility.disconnect();
//     resizeObserver.disconnect();
//     canvas.removeEventListener('pointerdown', onDown);
//     canvas.removeEventListener('pointermove', onMove);
//     canvas.removeEventListener('pointerup', onUp);
//     canvas.removeEventListener('pointerleave', onLeave);
//     canvas.removeEventListener('pointercancel', onCancel);
//     canvas.removeEventListener('wheel', onWheel);
//     resources.forEach((resource) => resource.dispose());
//     renderer.dispose();
//     canvas.remove();
//   };
// }

// /* ================================================================== 4. composant */

// /** Change quand le thème du document change, pour relire les variables CSS. */
// function useThemeRevision() {
//   const [revision, setRevision] = React.useState(0);
//   React.useEffect(() => {
//     const observer = new MutationObserver(() => setRevision((value) => value + 1));
//     observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
//     return () => observer.disconnect();
//   }, []);
//   return revision;
// }

// function CoinRackSelectorInner<TData>(
//   {
//     items,
//     preset,
//     layout,
//     shape,
//     finish,
//     base,
//     effects,
//     motion,
//     entrance,
//     activeId,
//     defaultActiveId,
//     onActiveChange,
//     onSelect,
//     onHoverChange,
//     autoPlay = false,
//     interval = 2800,
//     loop = true,
//     interaction,
//     theme,
//     classNames,
//     messages,
//     title,
//     header,
//     footer,
//     showLabel = true,
//     labelPlacement = 'top',
//     showArrows = false,
//     showDots = false,
//     renderLabel,
//     quality = 'high',
//     size = 1,
//     className,
//     style,
//     onKeyDown,
//     onPointerEnter,
//     onPointerLeave,
//     onFocus,
//     onBlur,
//     ...rest
//   }: CoinRackSelectorProps<TData>,
//   ref: React.ForwardedRef<CoinRackHandle>,
// ) {
//   const count = items.length;
//   const variant = resolveCoinVariant(preset, { layout, shape, finish, base, effects, motion, entrance });
//   const colors = { ...defaultTheme, ...theme };
//   const text = { ...defaultMessages, ...messages };
//   const behaviour: Required<CoinInteraction> = {
//     draggable: true,
//     wheel: false,
//     keyboard: true,
//     hoverLift: true,
//     pauseOnHover: true,
//     selectOnClick: true,
//     parallax: 0.5,
//     ...interaction,
//   };

//   const [internalId, setInternalId] = React.useState(defaultActiveId);
//   const wanted = items.findIndex((item) => item.id === (activeId ?? internalId));
//   const active = wanted >= 0 ? wanted : Math.floor(count / 2);
//   const current = items[active];
//   const [failed, setFailed] = React.useState(false);
//   const [paused, setPaused] = React.useState(false);

//   const select = (index: number) => {
//     const item = items[index];
//     if (!item || index === active) return;
//     setInternalId(item.id);
//     onActiveChange?.(item, index);
//   };
//   const step = (direction: number) =>
//     select(loop ? mod(active + direction, count) : clamp(active + direction, 0, count - 1));
//   const links = React.useRef<Array<HTMLElement | null>>([]);

//   React.useImperativeHandle(ref, () => ({
//     next: () => step(1),
//     previous: () => step(-1),
//     select: (id) => select(items.findIndex((item) => item.id === id)),
//   }));

//   // Toujours les dernières valeurs, sans reconstruire la scène.
//   const live = React.useRef({
//     state: {} as SceneState,
//     select,
//     activate: (_index: number) => {},
//     hover: (_index: number | null) => {},
//   });
//   live.current = {
//     state: { active, variant, loop, size, interaction: behaviour },
//     select,
//     activate: (index) => links.current[index]?.click(),
//     hover: (index) => onHoverChange?.(index === null ? null : items[index]),
//   };

//   React.useEffect(() => {
//     if (!autoPlay || paused || count < 2) return;
//     if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
//     const timer = setInterval(() => live.current.select(mod(live.current.state.active + 1, count)), interval);
//     return () => clearInterval(timer);
//   }, [autoPlay, paused, interval, count]);

//   const mount = React.useRef<HTMLDivElement>(null);
//   const themeRevision = useThemeRevision();
//   // La scène n'est reconstruite que si ce qui est dessiné change.
//   const signature = JSON.stringify([
//     items.map((item) => [item.id, item.color, item.icon, item.image, item.text]),
//     [variant.layout.name, variant.shape.name, variant.finish.name, variant.base.name],
//     variant.effects.map((effect) => effect.name),
//     variant.entrance.name,
//     colors,
//     quality,
//     loop,
//     themeRevision,
//   ]);

//   React.useEffect(() => {
//     const host = mount.current;
//     if (!host || !count) return;
//     let dispose: (() => void) | undefined;
//     let cancelled = false;
//     import('three')
//       .then((three) => {
//         if (cancelled) return;
//         dispose = createCoinScene({
//           three,
//           mount: host,
//           items,
//           theme: colors,
//           quality,
//           read: () => live.current.state,
//           request: (index) => live.current.select(index),
//           activate: (index) => live.current.activate(index),
//           hover: (index) => live.current.hover(index),
//         });
//         setFailed(false);
//       })
//       .catch(() => !cancelled && setFailed(true));
//     return () => {
//       cancelled = true;
//       dispose?.();
//     };
//     // `signature` résume tout ce qui impose une reconstruction.
//   }, [signature]);

//   const link = (item: CoinItem<TData>, index: number, props: React.HTMLAttributes<HTMLElement>, hidden = false) => {
//     const shared = {
//       ...props,
//       ref: hidden ? (element: HTMLElement | null) => void (links.current[index] = element) : undefined,
//       onClick: () => !item.disabled && onSelect?.(item, index),
//       'aria-current': index === active ? ('true' as const) : undefined,
//     };
//     return item.href && !item.disabled ? (
//       <a
//         key={item.id}
//         {...shared}
//         href={item.href}
//         target={item.target}
//         rel={item.target === '_blank' ? 'noreferrer' : undefined}
//       >
//         {props.children}
//       </a>
//     ) : (
//       <button key={item.id} {...shared} type="button" aria-disabled={item.disabled || undefined}>
//         {props.children}
//       </button>
//     );
//   };

//   const label = showLabel && current && (
//     <div className="flex flex-col items-center gap-2">
//       {link(current, active, {
//         className: cn(
//           'pointer-events-auto inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-1.5 text-sm backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
//           classNames?.label,
//         ),
//         children: renderLabel ? (
//           renderLabel(current, active)
//         ) : (
//           <>
//             <span aria-hidden className="size-2 rounded-full" style={{ background: current.color ?? colors.face }} />
//             {current.label}
//           </>
//         ),
//       })}
//       {current.description && (
//         <div className={cn('max-w-md text-sm opacity-75', classNames?.description)}>{current.description}</div>
//       )}
//     </div>
//   );

//   const arrow = (direction: number, name: string, glyph: string) => (
//     <button
//       type="button"
//       aria-label={name}
//       disabled={!loop && (direction < 0 ? active === 0 : active === count - 1)}
//       onClick={() => step(direction)}
//       className={cn(
//         'pointer-events-auto size-10 rounded-full border bg-background/60 text-lg backdrop-blur-md disabled:opacity-30',
//         classNames?.arrow,
//       )}
//     >
//       {glyph}
//     </button>
//   );

//   return (
//     <div
//       {...rest}
//       className={cn('relative isolate flex min-h-[560px] w-full flex-col overflow-hidden', classNames?.root, className)}
//       style={{ background: colors.background, color: colors.foreground, ...style }}
//       onKeyDown={(event) => {
//         onKeyDown?.(event);
//         if (!behaviour.keyboard || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
//         event.preventDefault();
//         step(event.key === 'ArrowRight' ? 1 : -1);
//       }}
//       onPointerEnter={(event) => {
//         onPointerEnter?.(event);
//         if (behaviour.pauseOnHover && event.pointerType === 'mouse') setPaused(true);
//       }}
//       onPointerLeave={(event) => {
//         onPointerLeave?.(event);
//         setPaused(false);
//       }}
//       onFocus={(event) => {
//         onFocus?.(event);
//         setPaused(true);
//       }}
//       onBlur={(event) => {
//         onBlur?.(event);
//         if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
//       }}
//     >
//       {!failed && (
//         <div ref={mount} aria-hidden className={cn('absolute inset-0 select-none touch-pan-y', classNames?.stage)} />
//       )}
//       <div
//         className={cn('pointer-events-none relative z-10 flex flex-col items-center gap-4 px-6 pt-10 text-center', classNames?.header)}
//       >
//         {header}
//         {title && (
//           <h2 className={cn('max-w-xl text-balance text-4xl font-medium tracking-tight', classNames?.title)}>{title}</h2>
//         )}
//         {labelPlacement === 'top' && label}
//       </div>

//       <nav
//         aria-label={text.list}
//         className={failed ? 'relative z-10 mt-8 flex flex-wrap justify-center gap-2 px-6' : 'sr-only'}
//       >
//         {items.map((item, index) =>
//           link(
//             item,
//             index,
//             {
//               className: failed ? 'rounded-full border px-4 py-2 text-sm aria-[current]:bg-accent' : undefined,
//               onFocus: () => select(index),
//               children: item.label,
//             },
//             true,
//           ),
//         )}
//       </nav>

//       <div className="pointer-events-none relative z-10 mt-auto flex flex-col items-center gap-4 px-6 pb-6">
//         {labelPlacement === 'bottom' && label}
//         {(showArrows || showDots) && (
//           <div className={cn('flex items-center gap-4', classNames?.arrows)}>
//             {showArrows && arrow(-1, text.previous, '‹')}
//             {showDots && (
//               <div className={cn('pointer-events-auto flex gap-2', classNames?.dots)}>
//                 {items.map((item, index) => (
//                   <button
//                     key={item.id}
//                     type="button"
//                     aria-label={text.goTo(item.label)}
//                     aria-pressed={index === active}
//                     onClick={() => select(index)}
//                     className={cn(
//                       'h-2 w-2 rounded-full bg-current opacity-30 transition-all aria-pressed:w-6 aria-pressed:opacity-100',
//                       classNames?.dot,
//                     )}
//                   />
//                 ))}
//               </div>
//             )}
//             {showArrows && arrow(1, text.next, '›')}
//           </div>
//         )}
//         {footer && <div className={cn('pointer-events-auto', classNames?.footer)}>{footer}</div>}
//       </div>
//     </div>
//   );
// }

// export const CoinRackSelector = React.forwardRef(CoinRackSelectorInner) as <TData = unknown>(
//   props: CoinRackSelectorProps<TData> & { ref?: React.Ref<CoinRackHandle> },
// ) => React.ReactElement;

// export default CoinRackSelector;
