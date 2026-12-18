import { getSyncLifecycle } from '@egen-civitas/esm-framework';
import ClockComponent from './clock/clock.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export const moduleName = '@egen/esm-clock-app';

// Horloge : extension posée dans l'arbre de régions (`region-slot`) (masquée tant qu'on ne la place pas à l'écran).
export const clock = getSyncLifecycle(ClockComponent, { featureName: 'clock', moduleName });
