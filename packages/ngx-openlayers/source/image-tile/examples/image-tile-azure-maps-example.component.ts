import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  SecurityContext,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { DomSanitizer } from '@angular/platform-browser';

import MapEvent from 'ol/MapEvent';
import { equals } from 'ol/array';
import { Coordinate } from 'ol/coordinate';
import { getIntersection, isEmpty, wrapAndSliceX } from 'ol/extent';
import { fromLonLat, getUserProjection, transformExtent } from 'ol/proj';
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
  readonly attributions: string[];
  readonly viewport: Viewport;
}

interface Viewport {
  readonly zoom: string;
  readonly bounds: string[];
}

function sameViewport(viewport: Viewport, previous?: Viewport): boolean {
  return previous?.zoom === viewport.zoom && equals(previous.bounds, viewport.bounds);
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
      @if (error(); as message) {
        <div class="mb-3 flex flex-wrap items-center gap-3">
          <p role="alert">{{ message }}</p>
          <button matButton="outlined" type="button" (click)="reenterKey()">Re-enter key</button>
        </div>
      }
      <wol-map
        class="h-96"
        tabindex="0"
        (wolPostRender)="loadInitialViewport($event)"
        (wolMoveEnd)="updateViewport($event)"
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
              (wolTileLoadError)="showTileError()"
            />
          </wol-tile-layer>
        }
      </wol-map>
    } @else {
      <form class="flex flex-wrap items-center gap-3" (submit)="showMap($event)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>Azure Maps subscription key</mat-label>
          <input
            #keyInput
            matInput
            type="password"
            autocomplete="off"
            required
            (input)="enteredKey.set(keyInput.value)"
          />
        </mat-form-field>
        <button matButton="filled" type="submit" [disabled]="!enteredKey().trim()">Show map</button>
      </form>
    }
  `,
})
export class WolImageTileAzureMapsExampleComponent {
  protected readonly basemaps = basemaps;
  protected readonly tileGrid = createXYZ({ minZoom: 1, maxZoom: 19, tileSize });
  protected readonly enteredKey = signal('');
  protected readonly session = signal<MapSession | null>(null);
  protected readonly selectedTileset = signal<TilesetId>(basemaps[0].tilesetId);
  protected readonly layers = signal<AzureTileLayer[]>([]);
  protected readonly error = signal<string | null>(null);

  private readonly sanitizer = inject(DomSanitizer);
  private viewport?: Viewport;
  private attributionRequest?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.attributionRequest?.abort());
  }

  protected showMap(event: Event): void {
    event.preventDefault();
    const key = this.enteredKey().trim();
    if (key) {
      const center = fromLonLat([2.35, 48.85], getUserProjection() ?? 'EPSG:3857');
      this.session.set({ key, center });
      this.enteredKey.set('');
    }
  }

  protected selectBasemap(tilesetId: TilesetId): void {
    if (this.selectedTileset() === tilesetId) return;
    this.selectedTileset.set(tilesetId);
    if (this.viewport) void this.loadViewport(this.viewport);
  }

  protected reenterKey(): void {
    this.attributionRequest?.abort();
    this.viewport = undefined;
    this.layers.set([]);
    this.selectedTileset.set(basemaps[0].tilesetId);
    this.error.set(null);
    this.session.set(null);
  }

  protected showTileError(): void {
    if (!this.error()) this.error.set('Some Azure Maps tiles could not be loaded.');
  }

  protected loadInitialViewport(event: MapEvent): void {
    if (!this.viewport) this.updateViewport(event);
  }

  protected updateViewport(event: MapEvent): void {
    const frameState = event.frameState;
    if (!frameState?.extent) return;
    const { extent, viewState } = frameState;
    const { projection } = viewState;
    const bounds = wrapAndSliceX(extent.slice(), projection)
      .map((slice) => getIntersection(slice, projection.getExtent()))
      .filter((slice) => !isEmpty(slice))
      .map((slice) => transformExtent(slice, projection, 'EPSG:4326').join(','));
    const zoom = String(this.tileGrid.getZForResolution(viewState.resolution));
    const viewport = { zoom, bounds };
    if (!bounds.length || sameViewport(viewport, this.viewport)) return;

    this.viewport = viewport;
    void this.loadViewport(viewport);
  }

  private async loadViewport(viewport: Viewport): Promise<void> {
    const key = this.session()?.key;
    if (!key) return;
    const { zoom, bounds } = viewport;
    const tilesetId = this.selectedTileset();
    this.attributionRequest?.abort();
    const controller = new AbortController();
    this.attributionRequest = controller;
    const { signal } = controller;

    try {
      const results = await Promise.all(
        bounds.map(async (bounds) => {
          const response = await fetch(azureUrl('attribution', key, tilesetId, { zoom, bounds }), {
            signal,
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
          });
          if (!response.ok) throw new Error('Attribution request failed.');

          const result: { copyrights?: unknown } | null = await response.json();
          if (!Array.isArray(result?.copyrights)) throw new Error('Invalid attribution response.');
          return result.copyrights as unknown[];
        }),
      );
      if (signal.aborted) return;

      const credits = results
        .flat()
        .filter((html): html is string => typeof html === 'string')
        .map((html) => this.sanitizer.sanitize(SecurityContext.HTML, html))
        .filter((html): html is string => !!html?.trim());
      const attributions = [...new Set(credits)];
      if (!attributions.length) throw new Error('Missing map attribution.');

      const [currentLayer] = this.layers();
      const sameTileset = currentLayer?.tilesetId === tilesetId;
      const sameCredits = sameTileset && equals(currentLayer.attributions, attributions);
      if (!sameTileset) this.error.set(null);
      this.layers.set([
        {
          tilesetId,
          url: sameTileset
            ? currentLayer.url
            : `${azureUrl('tile', key, tilesetId, { tileSize: String(tileSize) })}&zoom={z}&x={x}&y={y}`,
          attributions: sameCredits ? currentLayer.attributions : attributions,
          viewport,
        },
      ]);
    } catch {
      if (signal.aborted) return;
      controller.abort();
      const [currentLayer] = this.layers();
      if (
        currentLayer &&
        currentLayer.tilesetId !== tilesetId &&
        sameViewport(viewport, currentLayer.viewport)
      ) {
        this.selectedTileset.set(currentLayer.tilesetId);
      } else {
        this.layers.set([]);
      }
      this.error.set(
        'Unable to load Azure Maps attribution. Check your subscription key and allowed origins.',
      );
    } finally {
      if (this.attributionRequest === controller) this.attributionRequest = undefined;
    }
  }
}
