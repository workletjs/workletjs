import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import Map, { FrameState } from 'ol/Map';
import MapEvent from 'ol/MapEvent';
import { Extent } from 'ol/extent';
import TileLayer from 'ol/layer/Tile';
import {
  clearUserProjection,
  fromLonLat,
  getUserProjection,
  setUserProjection,
  toLonLat,
  transformExtent,
  useGeographic,
} from 'ol/proj';
import RenderEvent from 'ol/render/Event';
import ImageTile from 'ol/source/ImageTile';
import { TileSourceEvent } from 'ol/source/Tile';

import { WolMapComponent } from '@workletjs/ngx-openlayers/map';

import { WolImageTileAzureMapsExampleComponent } from './image-tile-azure-maps-example.component';

type Fixture = ComponentFixture<WolImageTileAzureMapsExampleComponent>;

function createExample(): Fixture {
  const fixture = TestBed.createComponent(WolImageTileAzureMapsExampleComponent);
  fixture.detectChanges();
  return fixture;
}

function host(fixture: Fixture): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function map(fixture: Fixture) {
  return fixture.debugElement
    .query(By.directive(WolMapComponent))
    ?.injector.get(WolMapComponent)
    .getInstance();
}

function requireMap(fixture: Fixture): Map {
  const activeMap = map(fixture);
  if (!activeMap) throw new Error('Expected a rendered map');
  return activeMap;
}

function geographicCenter(map: Map): number[] {
  const center = map.getView().getCenter();
  if (!center) throw new Error('Expected a map center');
  return toLonLat(center);
}

async function submitKey(fixture: Fixture, key: string): Promise<void> {
  const input = host(fixture).querySelector('input');
  const form = host(fixture).querySelector('form');
  if (!input || !form) throw new Error('Expected the subscription key form');
  input.value = key;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  fixture.detectChanges();
  await fixture.whenStable();
}

function renderViewport(map: Map, bounds: Extent, type = 'postrender'): FrameState {
  const viewState = map.getView().getState();
  const extent = transformExtent(bounds, 'EPSG:4326', viewState.projection);
  const layerStatesArray = map.getLayerGroup().getLayerStatesArray();
  const frameState = { extent, viewState, layerStatesArray } as FrameState;
  map.dispatchEvent(new RenderEvent('precompose', undefined, frameState));
  if (type === 'moveend') map.dispatchEvent(new MapEvent(type, map, frameState));
  map.dispatchEvent(new MapEvent('postrender', map, frameState));
  return frameState;
}

function button(fixture: Fixture, label: string): HTMLButtonElement {
  const element = [...host(fixture).querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === label,
  );
  if (!element) throw new Error(`Expected a button labelled "${label}"`);
  return element;
}

async function settle(fixture: Fixture): Promise<void> {
  await fixture.whenStable();
  fixture.detectChanges();
  await fixture.whenStable();
}

function tileSource(map: Map): ImageTile {
  const tileLayer = map.getAllLayers()[0];
  if (!(tileLayer instanceof TileLayer)) throw new Error('Expected a tile layer');
  const source = tileLayer.getSource();
  if (!(source instanceof ImageTile)) throw new Error('Expected an ImageTile source');
  return source;
}

function tileRequest(map: Map): URL {
  const source = tileSource(map);
  const setImageSrc = vi
    .spyOn(HTMLImageElement.prototype, 'src', 'set')
    .mockImplementation(() => undefined);
  try {
    source.getTile(12, 2074, 1409, 1, map.getView().getProjection())?.load();
    return new URL(setImageSrc.mock.lastCall?.[0] ?? '');
  } finally {
    setImageSrc.mockRestore();
  }
}

describe('WolImageTileAzureMapsExampleComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('requires a non-blank key before opening Paris at zoom 12 with the shared zoom limits', async () => {
    const fetchAttribution = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();

    expect(host(fixture).querySelector('form')).not.toBeNull();
    expect(map(fixture)).toBeUndefined();
    await submitKey(fixture, '   ');
    expect(map(fixture)).toBeUndefined();
    expect(fetchAttribution).not.toHaveBeenCalled();

    await submitKey(fixture, ' mock-key ');
    const activeMap = requireMap(fixture);
    const view = activeMap.getView();
    const [lon, lat] = geographicCenter(activeMap);
    expect(lon).toBeCloseTo(2.35);
    expect(lat).toBeCloseTo(48.85);
    expect(view.getZoom()).toBe(12);
    expect(view.getMinZoom()).toBe(1);
    expect(view.getMaxZoom()).toBe(19);
  });

  it('keeps keyboard focus on the key field when a browser error is submitted as the key', async () => {
    const fetchAttribution = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();

    await submitKey(fixture, ' net::ERR_CONNECTION_CLOSED ');

    expect(map(fixture)).toBeUndefined();
    expect(fetchAttribution).not.toHaveBeenCalled();
    const input = host(fixture).querySelector('input');
    expect(input).toBe(document.activeElement);
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    const hint = document.getElementById(input?.getAttribute('aria-describedby') ?? '');
    expect(hint?.textContent).toContain('Primary Key or Secondary Key');

    await submitKey(fixture, 'mock-key');
    expect(map(fixture)).toBeDefined();
    expect(host(fixture).textContent).not.toContain('Primary Key or Secondary Key');
  });

  it('opens Paris when another map example has enabled geographic coordinates', async () => {
    const previousProjection = getUserProjection();
    const fetchAttribution = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    useGeographic();
    try {
      await submitKey(fixture, 'mock-key');
      const view = requireMap(fixture).getView();

      expect(view.getCenter()).toEqual([expect.closeTo(2.35, 6), expect.closeTo(48.85, 6)]);
      expect(view.getZoom()).toBe(12);
      expect(getUserProjection()?.getCode()).toBe('EPSG:4326');
    } finally {
      if (previousProjection) setUserProjection(previousProjection);
      else clearUserProjection();
    }
  });

  it('waits for sanitized satellite attribution before displaying the corresponding tiles', async () => {
    const attribution = Promise.withResolvers<Response>();
    const fetchAttribution = vi.fn<typeof fetch>().mockReturnValue(attribution.promise);
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, '  mock+key/=  ');

    const activeMap = requireMap(fixture);
    const emptyFrame = { extent: null, viewState: activeMap.getView().getState() } as FrameState;
    const reportError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      activeMap.dispatchEvent(new RenderEvent('precompose', undefined, emptyFrame));
      activeMap.dispatchEvent(new MapEvent('postrender', activeMap, emptyFrame));
      expect(reportError).not.toHaveBeenCalled();
    } finally {
      reportError.mockRestore();
    }
    expect(fetchAttribution).not.toHaveBeenCalled();

    renderViewport(activeMap, [2, 48, 3, 49]);
    expect(activeMap.getAllLayers()).toHaveLength(0);
    const request = new URL(fetchAttribution.mock.lastCall?.[0]?.toString() ?? '');
    expect(request.origin + request.pathname).toBe('https://atlas.microsoft.com/map/attribution');
    expect(Object.fromEntries(request.searchParams)).toMatchObject({
      'api-version': '2024-04-01',
      'subscription-key': 'mock+key/=',
      tilesetId: 'microsoft.imagery',
      zoom: '12',
    });
    const bounds = request.searchParams.get('bounds')?.split(',').map(Number);
    expect(bounds).toEqual([2, 48, 3, 49].map((value) => expect.closeTo(value, 5)));

    attribution.resolve(Response.json({ copyrights: ['<a onclick="mock()">© Satellite</a>'] }));
    await settle(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await fixture.whenStable();

    const credit = host(fixture).querySelector('.ol-attribution li a');
    expect(credit?.textContent).toBe('© Satellite');
    expect(credit?.hasAttribute('onclick')).toBe(false);
    expect(host(fixture).querySelector('.ol-attribution')?.classList.contains('ol-collapsed')).toBe(
      false,
    );
    const tile = tileRequest(activeMap);
    expect(tile.origin + tile.pathname).toBe('https://atlas.microsoft.com/map/tile');
    expect(Object.fromEntries(tile.searchParams)).toMatchObject({
      'api-version': '2024-04-01',
      'subscription-key': 'mock+key/=',
      tilesetId: 'microsoft.imagery',
      tileSize: '256',
      zoom: '12',
      x: '2074',
      y: '1409',
    });
  });

  it('ignores the first attribution response if the map has already moved outside its bounds', async () => {
    const paris = Promise.withResolvers<Response>();
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockReturnValueOnce(paris.promise)
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Refreshed Paris'] }));
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    const parisBounds = [2, 48, 3, 49];
    renderViewport(activeMap, parisBounds);

    activeMap.getView().setCenter(fromLonLat([10, 45]));
    renderViewport(activeMap, [9, 44, 11, 46]);
    expect(fetchAttribution).toHaveBeenCalledTimes(1);
    paris.resolve(Response.json({ copyrights: ['© Paris'] }));
    await settle(fixture);
    expect(activeMap.getAllLayers().length).toBe(0);

    activeMap.getView().setCenter(fromLonLat([2.35, 48.85]));
    renderViewport(activeMap, parisBounds, 'moveend');
    await settle(fixture);
    const frame = renderViewport(activeMap, parisBounds);
    await fixture.whenStable();
    expect(fetchAttribution).toHaveBeenCalledTimes(2);
    expect(frame.layerStatesArray[0]?.visible).toBe(true);
    expect(host(fixture).querySelector('.ol-attribution li')?.textContent).toBe(
      '© Refreshed Paris',
    );
  });

  it.each([
    { change: 'bounds', bounds: [9, 44, 11, 46], zoom: 12 },
    { change: 'tile zoom', bounds: [2, 48, 3, 49], zoom: 13 },
  ])(
    'hides the tiles and credits while attribution for the new $change is pending',
    async ({ bounds, zoom }) => {
      const updated = Promise.withResolvers<Response>();
      const fetchAttribution = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(Response.json({ copyrights: ['© Initial credit'] }))
        .mockReturnValueOnce(updated.promise);
      vi.stubGlobal('fetch', fetchAttribution);
      const fixture = createExample();
      await submitKey(fixture, 'mock-key');
      const activeMap = requireMap(fixture);
      renderViewport(activeMap, [2, 48, 3, 49]);
      await settle(fixture);
      const source = tileSource(activeMap);
      const covered = renderViewport(activeMap, [2.1, 48.1, 2.9, 48.9]);
      expect(covered.layerStatesArray[0]?.visible).toBe(true);

      activeMap.getView().setZoom(zoom);
      const moving = renderViewport(activeMap, bounds);
      expect(moving.layerStatesArray[0]?.visible).toBe(false);
      expect(fetchAttribution).toHaveBeenCalledTimes(1);

      renderViewport(activeMap, bounds, 'moveend');
      await settle(fixture);
      expect(fetchAttribution).toHaveBeenCalledTimes(2);
      expect(host(fixture).querySelector('.ol-attribution li')).toBeNull();
      expect(host(fixture).querySelector('[role="status"]')?.textContent).toContain('Loading');

      updated.resolve(Response.json({ copyrights: ['© Updated credit'] }));
      await vi.waitFor(async () => {
        await settle(fixture);
        const refreshed = renderViewport(activeMap, bounds);
        expect(refreshed.layerStatesArray[0]?.visible).toBe(true);
      });
      expect(host(fixture).querySelector('.ol-attribution li')?.textContent).toBe(
        '© Updated credit',
      );
      expect(tileSource(activeMap)).toBe(source);
    },
  );

  it('uses the current viewport when refreshing attribution and switching between all three styles', async () => {
    const fetchAttribution = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const tileset = new URL(input.toString()).searchParams.get('tilesetId');
      return Response.json({ copyrights: [`© ${tileset}`] });
    });
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);

    const view = activeMap.getView();
    const center = fromLonLat([10, 45]);
    view.setCenter(center);
    view.setZoom(8);
    renderViewport(activeMap, [9, 44, 11, 46], 'moveend');
    await settle(fixture);

    const moved = new URL(fetchAttribution.mock.lastCall?.[0]?.toString() ?? '');
    expect(moved.searchParams.get('zoom')).toBe('8');
    expect(moved.searchParams.get('bounds')?.split(',').map(Number)).toEqual(
      [9, 44, 11, 46].map((value) => expect.closeTo(value, 5)),
    );

    for (const [label, tilesetId] of [
      ['Roads', 'microsoft.base.road'],
      ['Dark', 'microsoft.base.darkgrey'],
      ['Satellite', 'microsoft.imagery'],
    ]) {
      button(fixture, label).click();
      await settle(fixture);

      const request = new URL(fetchAttribution.mock.lastCall?.[0]?.toString() ?? '');
      expect(request.searchParams.get('tilesetId')).toBe(tilesetId);
      expect(request.searchParams.get('bounds')).toBe(moved.searchParams.get('bounds'));
      expect(tileRequest(activeMap).searchParams.get('tilesetId')).toBe(tilesetId);
      expect(button(fixture, label).getAttribute('aria-pressed')).toBe('true');
      expect(map(fixture)).toBe(activeMap);
      expect(view.getCenter()).toEqual(center);
      expect(view.getZoom()).toBe(8);
    }
  });

  it('combines attribution for the two sides of the antimeridian without duplicate credits', async () => {
    const fetchAttribution = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const bounds = new URL(input.toString()).searchParams.get('bounds');
      const provider = bounds?.startsWith('-') ? 'West coverage' : 'East coverage';
      return Response.json({ copyrights: ['© Shared provider', `© ${provider}`] });
    });
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [175, -5, 185, 5]);
    await settle(fixture);

    const ranges = fetchAttribution.mock.calls.map(([input]) =>
      new URL(input.toString()).searchParams.get('bounds')?.split(',').map(Number),
    );
    expect(ranges).toEqual([
      [175, -5, 180, 5].map((value) => expect.closeTo(value, 5)),
      [-180, -5, -175, 5].map((value) => expect.closeTo(value, 5)),
    ]);
    renderViewport(activeMap, [175, -5, 185, 5]);
    await fixture.whenStable();
    expect(
      [...host(fixture).querySelectorAll('.ol-attribution li')].map((item) => item.textContent),
    ).toEqual(['© Shared provider', '© East coverage', '© West coverage']);
  });

  it('keeps the current tiles and credits together while a newer basemap request supersedes an older one', async () => {
    const roads = Promise.withResolvers<Response>();
    const dark = Promise.withResolvers<Response>();
    const pending = Promise.withResolvers<Response>();
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }))
      .mockReturnValueOnce(roads.promise)
      .mockReturnValueOnce(dark.promise)
      .mockReturnValueOnce(pending.promise);
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);

    button(fixture, 'Roads').click();
    const roadsRequest = fetchAttribution.mock.lastCall?.[1]?.signal;
    button(fixture, 'Dark').click();
    expect(roadsRequest?.aborted).toBe(true);
    expect(tileRequest(activeMap).searchParams.get('tilesetId')).toBe('microsoft.imagery');

    dark.resolve(Response.json({ copyrights: ['© Dark'] }));
    await settle(fixture);
    roads.resolve(Response.json({ copyrights: ['© Roads'] }));
    await settle(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await fixture.whenStable();
    expect(tileRequest(activeMap).searchParams.get('tilesetId')).toBe('microsoft.base.darkgrey');
    expect(host(fixture).querySelector('.ol-attribution li')?.textContent).toBe('© Dark');

    renderViewport(activeMap, [3, 48, 4, 49], 'moveend');
    const pendingRequest = fetchAttribution.mock.lastCall?.[1]?.signal;
    fixture.destroy();
    expect(pendingRequest?.aborted).toBe(true);
    pending.resolve(Response.json({ copyrights: ['© Unused credit'] }));
  });

  it('keeps credited satellite tiles visible when a different style fails at that viewport', async () => {
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }))
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Roads'] }));
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);
    const satellite = tileSource(activeMap);
    renderViewport(activeMap, [3, 48, 4, 49], 'moveend');
    await settle(fixture);

    button(fixture, 'Roads').click();
    await settle(fixture);
    renderViewport(activeMap, [3, 48, 4, 49]);
    await fixture.whenStable();

    expect(tileSource(activeMap)).toBe(satellite);
    expect(host(fixture).querySelector('.ol-attribution li')?.textContent).toBe('© Satellite');
    expect(host(fixture).querySelector('[role="alert"]')?.textContent).toContain('attribution');
    expect(button(fixture, 'Re-enter key')).toBeDefined();
    expect(button(fixture, 'Satellite').getAttribute('aria-pressed')).toBe('true');
    expect(button(fixture, 'Roads').getAttribute('aria-pressed')).toBe('false');

    button(fixture, 'Retry').click();
    await settle(fixture);
    expect(tileRequest(activeMap).searchParams.get('tilesetId')).toBe('microsoft.base.road');
    expect(button(fixture, 'Roads').getAttribute('aria-pressed')).toBe('true');
    expect(host(fixture).querySelector('[role="alert"]')).toBeNull();
  });

  it('hides the previous basemap when its credits have not reached the viewport of a failed switch', async () => {
    const refreshedSatellite = Promise.withResolvers<Response>();
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Initial coverage'] }))
      .mockReturnValueOnce(refreshedSatellite.promise)
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);

    renderViewport(activeMap, [3, 48, 4, 49], 'moveend');
    button(fixture, 'Roads').click();
    await settle(fixture);

    expect(activeMap.getAllLayers()).toHaveLength(0);
    expect(host(fixture).querySelector('[role="alert"]')?.textContent).toContain('attribution');
    refreshedSatellite.resolve(Response.json({ copyrights: ['© Satellite'] }));
    await settle(fixture);
    expect(activeMap.getAllLayers()).toHaveLength(0);
  });

  it.each([
    {
      failure: 'a connection error',
      request: () => Promise.reject(new TypeError('Failed to fetch')),
      message: /could not reach atlas\.microsoft\.com.*network or proxy/i,
    },
    {
      failure: 'an authorization response',
      request: async () => new Response(null, { status: 401 }),
      message: /HTTP 401.*subscription key/i,
    },
    {
      failure: 'an unavailable service',
      request: async () => new Response(null, { status: 503 }),
      message: /Azure Maps.*HTTP 503/i,
    },
  ])('shows actionable attribution feedback for $failure', async ({ request, message }) => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockImplementation(request));
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);

    expect(activeMap.getAllLayers()).toHaveLength(0);
    expect(host(fixture).querySelector('[role="alert"]')?.textContent).toMatch(message);
    expect(button(fixture, 'Re-enter key')).toBeDefined();
  });

  it('retries attribution at the same viewport with the current key after a connection failure', async () => {
    const attribution = Promise.withResolvers<Response>();
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockReturnValueOnce(attribution.promise);
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);
    const originalRequest = fetchAttribution.mock.lastCall?.[0];

    button(fixture, 'Retry').click();
    fixture.detectChanges();
    expect(fetchAttribution).toHaveBeenCalledTimes(2);
    expect(fetchAttribution.mock.lastCall?.[0]).toBe(originalRequest);
    expect(host(fixture).querySelector('[role="status"]')?.textContent).toContain('Loading');
    expect(activeMap.getAllLayers()).toHaveLength(0);

    attribution.resolve(Response.json({ copyrights: ['© Satellite'] }));
    await vi.waitFor(async () => {
      await settle(fixture);
      expect(activeMap.getAllLayers()).toHaveLength(1);
    });

    expect(map(fixture)).toBe(activeMap);
    expect(tileRequest(activeMap).searchParams.get('subscription-key')).toBe('mock-key');
    expect(host(fixture).querySelector('[role="alert"]')).toBeNull();
    expect(host(fixture).querySelector('[role="status"]')).toBeNull();
  });

  it('hides tiles when their attribution fails and reopens Paris after a new key is entered', async () => {
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }))
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Roads'] }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }));
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'old-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);
    button(fixture, 'Roads').click();
    await settle(fixture);
    activeMap.getView().setZoom(8);
    renderViewport(activeMap, [0, 47, 5, 50], 'moveend');
    await settle(fixture);

    expect(activeMap.getAllLayers()).toHaveLength(0);
    expect(host(fixture).querySelector('[role="alert"]')?.textContent).toContain('attribution');
    button(fixture, 'Re-enter key').click();
    await settle(fixture);
    expect(map(fixture)).toBeUndefined();
    expect(host(fixture).querySelector('input')?.value).toBe('');

    await submitKey(fixture, 'new-key');
    const reopened = requireMap(fixture);
    const [lon, lat] = geographicCenter(reopened);
    expect(lon).toBeCloseTo(2.35);
    expect(lat).toBeCloseTo(48.85);
    expect(reopened.getView().getZoom()).toBe(12);
    renderViewport(reopened, [2, 48, 3, 49]);
    await settle(fixture);
    const tile = tileRequest(reopened);
    expect(tile.searchParams.get('subscription-key')).toBe('new-key');
    expect(tile.searchParams.get('tilesetId')).toBe('microsoft.imagery');
    expect(host(fixture).querySelector('[role="alert"]')).toBeNull();
  });

  it('loads the initial viewport with the new key after a final frame from the old map', async () => {
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(Response.json({ copyrights: ['© New session'] }));
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    const parisBounds = [2, 48, 3, 49];
    await submitKey(fixture, 'old-key');
    const oldMap = requireMap(fixture);
    renderViewport(oldMap, parisBounds);
    await settle(fixture);

    button(fixture, 'Re-enter key').click();
    renderViewport(oldMap, parisBounds, 'moveend');
    await settle(fixture);
    expect(fetchAttribution).toHaveBeenCalledTimes(1);

    await submitKey(fixture, 'new-key');
    const newMap = requireMap(fixture);
    renderViewport(newMap, parisBounds);
    await settle(fixture);

    const request = new URL(fetchAttribution.mock.lastCall?.[0]?.toString() ?? '');
    expect(fetchAttribution).toHaveBeenCalledTimes(2);
    expect(request.searchParams.get('subscription-key')).toBe('new-key');
    expect(tileRequest(newMap).searchParams.get('tilesetId')).toBe('microsoft.imagery');
  });

  it('lets a tile failure return to the empty key form and cancels a pending attribution update', async () => {
    const pending = Promise.withResolvers<Response>();
    const fetchAttribution = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ copyrights: ['© Satellite'] }))
      .mockReturnValueOnce(pending.promise);
    vi.stubGlobal('fetch', fetchAttribution);
    const fixture = createExample();
    await submitKey(fixture, 'mock-key');
    const activeMap = requireMap(fixture);
    renderViewport(activeMap, [2, 48, 3, 49]);
    await settle(fixture);

    const source = tileSource(activeMap);
    const tile = source.getTile(12, 2074, 1409, 1, activeMap.getView().getProjection());
    if (!tile) throw new Error('Expected an Azure Maps tile');
    source.dispatchEvent(new TileSourceEvent('tileloaderror', tile));
    await settle(fixture);
    expect(tileSource(activeMap)).toBe(source);
    expect(host(fixture).querySelector('[role="alert"]')?.textContent).toContain('tiles');

    renderViewport(activeMap, [0, 47, 5, 50], 'moveend');
    const signal = fetchAttribution.mock.lastCall?.[1]?.signal;
    button(fixture, 'Re-enter key').click();
    source.dispatchEvent(new TileSourceEvent('tileloaderror', tile));
    await settle(fixture);
    expect(signal?.aborted).toBe(true);
    expect(host(fixture).querySelector('input')?.value).toBe('');
    pending.resolve(Response.json({ copyrights: ['© Unused credit'] }));

    await submitKey(fixture, 'new-key');
    expect(host(fixture).querySelector('[role="alert"]')).toBeNull();
  });
});
