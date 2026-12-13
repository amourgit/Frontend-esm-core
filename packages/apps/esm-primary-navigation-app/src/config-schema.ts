import { Type, validator, validators } from '@egen-civitas/esm-framework';
import defaultComposition from './default-composition.json';
import { offsetMinutes } from './intranet-topbar/kit/transient-time';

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
    levels: {
      order: {
        _type: Type.Array,
        _elements: { _type: Type.String },
        _default: [],
        _description:
          'Level names pinned at the top of the TopBar stack, in this order. Takes precedence over the `rank` declared by apps. Levels not listed follow, ordered by rank then by name.',
      },
      hidden: {
        _type: Type.Array,
        _elements: { _type: Type.String },
        _default: [],
        _description:
          'Level names that are never rendered. Their content is shown on the previous rendered level of the stack, in its default region. The first level of the stack cannot be hidden.',
      },
      keep: {
        _type: Type.Array,
        _elements: { _type: Type.String },
        _default: [],
        _description: 'Level names always rendered, even when no app has put anything in them (empty row).',
      },
      max: {
        _type: Type.Number,
        _default: 8,
        _description:
          'Maximum number of rendered TopBar levels. Content of the levels beyond this maximum is shown on the last rendered level.',
      },
    },
    layout: {
      _type: Type.Object,
      _default: defaultComposition,
      _description:
        'Base composition of the TopBar: { levels, regions, items, levelOrder? }. Each region has a `parent` (another region id or `@<level>`) and an `order`; each item (extension id) may set `parent` and `order`. Users customise on top of it (right click on the TopBar). The toolbox "Export" produces this document.',
    },
    customizable: {
      _type: Type.Boolean,
      _default: true,
      _description: 'Whether users may rearrange the TopBar. When false, only `layout` applies.',
    },
    dragShortcut: {
      _type: Type.Array,
      _elements: { _type: Type.String },
      _default: ['AltRight'],
      _description:
        'Keys to HOLD (KeyboardEvent.code values) to drag levels, regions and items in the TopBar. Default: the right Alt key (AltGr). Users may override it from the TopBar toolbox.',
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
    levels: { order: string[]; hidden: string[]; keep: string[]; max: number };
    layout: Record<string, unknown>;
    customizable: boolean;
    dragShortcut: string[];
    announcements: { requireOffset: boolean; defaultOffset: string };
  };
};
