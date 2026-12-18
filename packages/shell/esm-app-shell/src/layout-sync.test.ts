// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupLayoutHeightSync } from './layout-sync';

class FakeResizeObserver {
  constructor(private cb: () => void) {}
  observe() {
    this.cb();
  }
  disconnect() {}
}

const heights = new Map<Element, number>();
let stop = () => {};

const flushFrame = async () => {
  await new Promise((resolve) => setTimeout(resolve, 30));
};
const footerVar = () => document.documentElement.style.getPropertyValue('--egen-footer-height');

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => setTimeout(cb, 0) as unknown as number);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return { height: heights.get(this) ?? 0 } as DOMRect;
  });
});

afterEach(() => {
  stop();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
  heights.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('hauteur de la barre du haut', () => {
  it('mesure la région `page.haut` dès qu’elle existe', async () => {
    const region = document.createElement('div');
    region.setAttribute('data-region-id', 'page.haut');
    heights.set(region, 72);
    document.body.appendChild(region);
    stop = setupLayoutHeightSync();
    await flushFrame();
    expect(document.documentElement.style.getPropertyValue('--egen-navbar-height')).toBe('72px');
  });

  it('attend que la région apparaisse puis la mesure', async () => {
    stop = setupLayoutHeightSync();
    await flushFrame();
    expect(document.documentElement.style.getPropertyValue('--egen-navbar-height')).toBe('');

    const region = document.createElement('div');
    region.setAttribute('data-region-id', 'page.haut');
    heights.set(region, 48);
    document.body.appendChild(region);
    await flushFrame();
    await flushFrame();
    expect(document.documentElement.style.getPropertyValue('--egen-navbar-height')).toBe('48px');
  });
});

describe('hauteur du bas (footer)', () => {
  it('mesure la région `page.bas` dès qu’elle existe', async () => {
    stop = setupLayoutHeightSync();
    const region = document.createElement('div');
    region.setAttribute('data-region-id', 'page.bas');
    heights.set(region, 48);
    document.body.appendChild(region);
    await flushFrame();
    await flushFrame();
    expect(footerVar()).toBe('48px');
  });

  it('attend que la région apparaisse puis la mesure', async () => {
    stop = setupLayoutHeightSync();
    await flushFrame();
    expect(footerVar()).toBe('');

    const region = document.createElement('div');
    region.setAttribute('data-region-id', 'page.bas');
    heights.set(region, 56);
    document.body.appendChild(region);
    await flushFrame();
    await flushFrame();
    expect(footerVar()).toBe('56px');
  });
});

describe('remontage de la région', () => {
  it('suit le nouveau nœud quand la région est remontée ailleurs', async () => {
    const first = document.createElement('div');
    first.setAttribute('data-region-id', 'page.bas');
    heights.set(first, 40);
    document.body.appendChild(first);
    stop = setupLayoutHeightSync();
    await flushFrame();
    expect(footerVar()).toBe('40px');

    first.remove();
    const second = document.createElement('div');
    second.setAttribute('data-region-id', 'page.bas');
    heights.set(second, 90);
    document.body.appendChild(second);
    await flushFrame();
    await flushFrame();
    expect(footerVar()).toBe('90px');
  });
});
