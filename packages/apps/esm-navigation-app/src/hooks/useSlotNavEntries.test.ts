import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAssignedExtensions } from '@egen-civitas/esm-framework';
import { useSlotNavEntries } from './useSlotNavEntries';

vi.mock('@egen-civitas/esm-framework', () => ({
  TOPBAR_NAV_SLOT: 'topbar-nav-slot',
  useAssignedExtensions: vi.fn(),
  isNavEntryMeta: (m: unknown) => Boolean(m && typeof m === 'object' && 'section' in m && 'label' in m && 'route' in m),
}));

const meta = (route: string) => ({ section: 'docs', label: route, route });

describe('useSlotNavEntries', () => {
  it('lit le slot neutre de navigation et ignore les meta invalides', () => {
    vi.mocked(useAssignedExtensions).mockImplementation(((slot: string) =>
      slot === 'topbar-nav-slot'
        ? [
            { name: 'a', moduleName: '@egen/esm-a', meta: meta('docs/a') },
            { name: 'b', moduleName: '@egen/esm-b', meta: meta('docs/b') },
            { name: 'casse', moduleName: '@egen/esm-c', meta: { section: 'docs' } },
          ]
        : []) as unknown as typeof useAssignedExtensions);

    const { result } = renderHook(() => useSlotNavEntries());
    expect(result.current.map((e) => e.name).sort()).toEqual(['a', 'b']);
    expect(result.current.map((e) => e.moduleName).sort()).toEqual(['@egen/esm-a', '@egen/esm-b']);
    expect(result.current[0].meta.route).toMatch(/^docs\//);
  });
});
