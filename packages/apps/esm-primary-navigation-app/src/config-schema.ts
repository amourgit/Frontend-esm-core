import { Type, validator, validators } from '@egen-civitas/esm-framework';
import { offsetMinutes } from '@egen/ui-kit/internal';

export const configSchema = {
  logo: {
    src: {
      _type: Type.String,
      _default: '',
      _description: 'The path or URL to the logo image. If set to an empty string, the default EGEN logo will be used.',
      _validators: [validators.isUrl],
    },
    alt: {
      _type: Type.String,
      _default: 'Logo',
      _description: 'The alternative text for the logo image, displayed when the image cannot be loaded or on hover.',
    },
    name: {
      _type: Type.String,
      _default: '',
      _description: 'The organization name displayed when image is absent',
    },
    link: {
      _type: Type.String,
      _default: '${egenSpaBase}/home',
      _description: 'The link to redirect to when the logo is clicked',
      _validators: [validators.isUrl],
    },
  },
  topbar: {
    layout: {
      _type: Type.Object,
      _default: {
        screens: {},
        regions: {
          'topbar.principal': {
            name: 'TopBar',
            order: 10,
            rules: { keep: true },
            layout: { mode: 'flex', direction: 'column' },
            size: { shrink: 0 },
          },
          'topbar.main': {
            name: 'Principal',
            parent: 'topbar.principal',
            order: 10,
            rules: { keep: true },
            layout: { mode: 'flex', direction: 'row', justify: 'flex-start' },
            size: { width: '100%', shrink: 0 },
          },
          'topbar.secondary': {
            name: 'Secondaire',
            parent: 'topbar.principal',
            order: 20,
            rules: { keep: true },
            layout: { mode: 'flex', direction: 'row', justify: 'flex-start' },
            size: { width: '100%', shrink: 0 },
          },
        },
        elements: {},
      },
      _description:
        'Deployment starting point for the TopBar, as a regions document: { screens, regions, elements }. Region ids must start with "topbar." (topbar.principal is adopted under page.haut and contains the levels: topbar.main and topbar.secondary by default). Default: the two empty level rows; every injected option waits hidden until someone places it (Settings > TopBar layout).',
    },
    sortShortcut: {
      _type: Type.String,
      _default: 'Control+AltLeft',
      _description: 'Keys held to sort regions with the mouse while editing.',
    },
    announcements: {
      requireOffset: {
        _type: Type.Boolean,
        _default: true,
        _description:
          'Transient levels (banners): require an ISO 8601 date-time WITH a UTC offset for startsAt/expiresAt (e.g. 2026-11-06T09:00:00+01:00). When false, a date-time without offset is read in `defaultOffset`.',
      },
      defaultOffset: {
        _type: Type.String,
        _default: '+01:00',
        _description:
          'UTC offset applied to ISO date-times written without one, only when `requireOffset` is false (e.g. +01:00, -05:00, Z).',
        _validators: [
          validator((v) => typeof v === 'string' && offsetMinutes(v) !== null, 'must be Z or ±HH:MM (e.g. +01:00)'),
        ],
      },
    },
  },
};

export type ConfigSchema = {
  logo: {
    src: string;
    alt: string;
    name: string;
    link: string;
  };
  topbar: {
    layout: Record<string, unknown>;
    sortShortcut: string;
    announcements: { requireOffset: boolean; defaultOffset: string };
  };
};
