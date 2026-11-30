import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  SecurityContext,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DomSanitizer } from '@angular/platform-browser';

import { ViewStateLayerStateExtent } from 'ol/View';
import { equals } from 'ol/array';
import { Coordinate } from 'ol/coordinate';
import { Extent, containsExtent, getIntersection, isEmpty, wrapAndSliceX } from 'ol/extent';
import { fromLonLat, getUserProjection, transformExtent } from 'ol/proj';
import RenderEvent from 'ol/render/Event';
import { Attribution } from 'ol/source/Source';
import { createXYZ } from 'ol/tilegrid';

import { WolTileLayerModule } from '@workletjs/ngx-openlayers/layer/tile';
import { WolMapModule } from '@workletjs/ngx-openlayers/map';
import { WolImageTileSourceModule } from '@workletjs/ngx-openlayers/source/image-tile';
import { WolViewModule } from '@workletjs/ngx-openlayers/view';

const tileSize = 256;
const basemaps = [
  { label: 'Satellite', tilesetId: 'microsoft.imagery' },
  { label: 'Roads', tilesetId: 'microsoft.base.road' },
  { label: 'Dark', tilesetId: 'microsoft.base.darkgrey' },
] as const;

type TilesetId = (typeof basemaps)[number]['tilesetId'];

interface MapSession {
  readonly key: string;
  readonly center: Coordinate;
}

interface AzureTileLayer {
  readonly tilesetId: TilesetId;
  readonly url: string;
  readonly attributions: Attribution;
  readonly viewport: Viewport;
}

interface Viewport {
  readonly zoom: number;
  readonly bounds: Extent[];
}

interface MapLoadError {
  readonly message: string;
  readonly retryTilesetId?: TilesetId;
}

class AttributionRequestError extends Error {}

function sameViewport(viewport?: Viewport, previous?: Viewport): boolean {
  if (!viewport || !previous) return viewport === previous;
  return (
    viewport.zoom === previous.zoom &&
    viewport.bounds.length === previous.bounds.length &&
    viewport.bounds.every((extent, index) => equals(extent, previous.bounds[index]))
  );
}

function coversViewport(coverage?: Viewport, viewport?: Viewport): boolean {
  return (
    !!coverage &&
    !!viewport &&
    coverage.zoom === viewport.zoom &&
    viewport.bounds.every((extent) =>
      coverage.bounds.some((bound) => containsExtent(bound, extent)),
    )
  );
}

function azureUrl(
  endpoint: 'tile' | 'attribution',
  key: string,
  tilesetId: TilesetId,
  params: Record<string, string>,
): string {
  const query = new URLSearchParams({
    'api-version': '2024-04-01',
    'subscription-key': key,
    tilesetId,
    ...params,
  });
  return `https://atlas.microsoft.com/map/${endpoint}?${query}`;
}

@Component({
  selector: 'wol-image-tile-azure-maps-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    WolMapModule,
    WolViewModule,
    WolTileLayerModule,
    WolImageTileSourceModule,
  ],
  template: `
    @if (session(); as activeSession) {
      <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Basemap style">
        @for (basemap of basemaps; track basemap.tilesetId) {
          <button
            type="button"
            [matButton]="basemap.tilesetId === selectedTileset() ? 'filled' : 'outlined'"
            [attr.aria-pressed]="basemap.tilesetId === selectedTileset()"
            (click)="selectBasemap(basemap.tilesetId)"
          >
            {{ basemap.label }}
          </button>
        }
      </div>
      @if (error(); as failure) {
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <p role="alert">{{ failure.message }}</p>
          @if (failure.retryTilesetId) {
            <button matButton="outlined" type="button" (click)="retryAttribution()">Retry</button>
          }
          <button matButton="outlined" type="button" (click)="reenterKey()">Re-enter key</button>
        </div>
      }
      <wol-map
        class="h-96"
        tabindex="0"
        (wolPreCompose)="prepareFrame(activeSession, $event)"
        (wolMoveEnd)="refreshAttribution(activeSession)"
      >
        <wol-view
          [wolCenter]="activeSession.center"
          [wolZoom]="12"
          [wolMinZoom]="tileGrid.getMinZoom()"
          [wolMaxZoom]="tileGrid.getMaxZoom()"
        />
        @for (layer of layers(); track layer.tilesetId) {
          <wol-tile-layer>
            <wol-image-tile-source
              [wolUrl]="layer.url"
              [wolTileGrid]="tileGrid"
              wolCrossOrigin="anonymous"
              wolReferrerPolicy="no-referrer"
              [wolAttributions]="layer.attributions"
              [wolAttributionsCollapsible]="false"
              (wolTileLoadError)="showTileError(activeSession)"
            />
          </wol-tile-layer>
        }
      </wol-map>
      @if (!error() && loading()) {
        <p class="mt-3" role="status">Loading Azure Maps…</p>
      }
    } @else {
      <form class="flex flex-wrap items-center gap-3" (submit)="showMap($event, keyInput)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Azure Maps subscription key</mat-label>
          <input
            #keyInput
            matInput
            type="password"
            autocomplete="off"
            required
            [formControl]="enteredKey"
          />
          @if (enteredKey.hasError('browserDiagnostic')) {
            <mat-error
              >Copy the Primary Key or Secondary Key from your Azure Maps account.</mat-error
            >
          }
        </mat-form-field>
        <button matButton="filled" type="submit" [disabled]="!enteredKey.value.trim()">
          Show map
        </button>
      </form>
    }
  `,
})
export class WolImageTileAzureMapsExampleComponent {
  private readonly viewport = signal<Viewport | undefined>(undefined, { equal: sameViewport });

  protected readonly basemaps = basemaps;
  protected readonly tileGrid = createXYZ({ minZoom: 1, maxZoom: 19, tileSize });
  protected readonly enteredKey = new FormControl('', { nonNullable: true });
  protected readonly session = signal<MapSession | null>(null);
  protected readonly selectedTileset = signal<TilesetId>(basemaps[0].tilesetId);
  protected readonly layers = signal<AzureTileLayer[]>([]);
  protected readonly error = signal<MapLoadError | null>(null);
  protected readonly loading = computed(
    () => !coversViewport(this.layers()[0]?.viewport, this.viewport()),
  );

  private readonly sanitizer = inject(DomSanitizer);
  private requestedViewport?: Viewport;
  private attributionRequest?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.attributionRequest?.abort());
  }

  protected showMap(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const key = this.enteredKey.value.trim();
    if (!key) return;
    if (/^net::ERR_[A-Z0-9_]+$/.test(key)) {
      this.enteredKey.setErrors({ browserDiagnostic: true });
      this.enteredKey.markAsTouched();
      input.focus();
      return;
    }

    const center = fromLonLat([2.35, 48.85], getUserProjection() ?? 'EPSG:3857');
    this.session.set({ key, center });
    this.enteredKey.reset();
  }

  protected selectBasemap(tilesetId: TilesetId): void {
    if (this.selectedTileset() === tilesetId) return;
    this.selectedTileset.set(tilesetId);
    const viewport = this.viewport();
    if (viewport) void this.loadViewport(viewport);
  }

  protected retryAttribution(): void {
    const tilesetId = this.error()?.retryTilesetId;
    const viewport = this.viewport();
    if (!tilesetId || !viewport) return;
    this.selectedTileset.set(tilesetId);
    void this.loadViewport(viewport);
  }

  protected reenterKey(): void {
    this.session.set(null);
    this.attributionRequest?.abort();
    this.attributionRequest = undefined;
    this.viewport.set(undefined);
    this.requestedViewport = undefined;
    this.layers.set([]);
    this.selectedTileset.set(basemaps[0].tilesetId);
    this.error.set(null);
  }

  protected showTileError(session: MapSession): void {
    if (this.session() === session && !this.error()) {
      this.error.set({ message: 'Some Azure Maps tiles could not be loaded.' });
    }
  }

  protected prepareFrame(session: MapSession, event: RenderEvent): void {
    const frameState = event.frameState;
    if (this.session() !== session || !frameState?.extent) return;
    const { viewState, layerStatesArray } = frameState;
    const view = { extent: frameState.extent, viewState, layerStatesArray };
    const firstViewport = !this.viewport();
    const viewport = this.readViewport(view);
    this.viewport.set(viewport);

    // Check the credits bound to each source before OpenLayers draws this frame.
    for (const layerState of layerStatesArray) {
      layerState.visible &&= layerState.layer.getAttributions(view).length > 0;
    }

    if (firstViewport && viewport) void this.loadViewport(viewport);
  }

  protected refreshAttribution(session: MapSession): void {
    if (this.session() !== session) return;
    const viewport = this.viewport();
    if (viewport && !sameViewport(viewport, this.requestedViewport)) {
      void this.loadViewport(viewport);
    }
  }

  private readViewport(frameState: ViewStateLayerStateExtent): Viewport | undefined {
    const { extent, viewState } = frameState;
    const { projection } = viewState;
    const bounds = wrapAndSliceX(extent.slice(), projection)
      .map((slice) => getIntersection(slice, projection.getExtent()))
      .filter((slice) => !isEmpty(slice))
      .map((slice) => transformExtent(slice, projection, 'EPSG:4326'));
    const zoom = this.tileGrid.getZForResolution(viewState.resolution);
    return bounds.length ? { zoom, bounds } : undefined;
  }

  private async loadViewport(viewport: Viewport): Promise<void> {
    const key = this.session()?.key;
    if (!key) return;
    const { zoom, bounds } = viewport;
    const tilesetId = this.selectedTileset();
    if (this.error()?.retryTilesetId) this.error.set(null);
    this.attributionRequest?.abort();
    const controller = new AbortController();
    this.attributionRequest = controller;
    this.requestedViewport = viewport;
    const { signal } = controller;

    try {
      const results = await Promise.all(
        bounds.map(async (extent) => {
          const url = azureUrl('attribution', key, tilesetId, {
            zoom: String(zoom),
            bounds: extent.join(','),
          });
          const response = await fetch(url, {
            signal,
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          }).catch(() => null);
          if (!response) {
            throw new AttributionRequestError(
              'Could not reach atlas.microsoft.com for map attribution. Check your network or proxy, then retry. If your Azure Maps account restricts CORS, check the allowed origins.',
            );
          }
          if (!response.ok) {
            const message = `Azure Maps returned HTTP ${response.status} while loading map attribution.`;
            const denied = response.status === 401 || response.status === 403;
            throw new AttributionRequestError(
              denied ? `${message} Check your subscription key and allowed origins.` : message,
            );
          }

          const result: { copyrights?: unknown } | null = await response.json();
          if (!Array.isArray(result?.copyrights)) throw new Error('Invalid attribution response.');
          return result.copyrights as unknown[];
        }),
      );
      if (signal.aborted || !coversViewport(viewport, this.viewport())) return;

      const credits = results
        .flat()
        .filter((html): html is string => typeof html === 'string')
        .map((html) => this.sanitizer.sanitize(SecurityContext.HTML, html))
        .filter((html): html is string => !!html?.trim());
      const attributions = [...new Set(credits)];
      if (!attributions.length) throw new Error('Missing map attribution.');

      const [currentLayer] = this.layers();
      const sameTileset = currentLayer?.tilesetId === tilesetId;
      if (!sameTileset) this.error.set(null);
      this.layers.set([
        {
          tilesetId,
          url: sameTileset
            ? currentLayer.url
            : `${azureUrl('tile', key, tilesetId, { tileSize: String(tileSize) })}&zoom={z}&x={x}&y={y}`,
          attributions: (frameState) =>
            coversViewport(viewport, this.readViewport(frameState)) ? attributions : [],
          viewport,
        },
      ]);
    } catch (error) {
      if (signal.aborted) return;
      controller.abort();
      const currentViewport = this.viewport();
      if (!coversViewport(viewport, currentViewport)) return;
      const [currentLayer] = this.layers();
      if (
        currentLayer &&
        currentLayer.tilesetId !== tilesetId &&
        coversViewport(currentLayer.viewport, currentViewport)
      ) {
        this.selectedTileset.set(currentLayer.tilesetId);
      } else {
        this.layers.set([]);
      }
      this.error.set({
        message:
          error instanceof AttributionRequestError
            ? error.message
            : 'Unable to load Azure Maps attribution.',
        retryTilesetId: tilesetId,
      });
    } finally {
      if (this.attributionRequest === controller) {
        this.attributionRequest = undefined;
        if (!coversViewport(viewport, this.viewport())) this.requestedViewport = undefined;
      }
    }
  }
}
