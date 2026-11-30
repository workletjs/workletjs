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
import { getIntersection, isEmpty, wrapAndSliceX } from 'ol/extent';
import { fromLonLat, transformExtent } from 'ol/proj';
import { createXYZ } from 'ol/tilegrid';

import { WolTileLayerModule } from '@workletjs/ngx-openlayers/layer/tile';
import { WolMapModule } from '@workletjs/ngx-openlayers/map';
import { WolImageTileSourceModule } from '@workletjs/ngx-openlayers/source/image-tile';
import { WolViewModule } from '@workletjs/ngx-openlayers/view';

const basemaps = [
  { label: 'Satellite', tilesetId: 'microsoft.imagery' },
  { label: 'Roads', tilesetId: 'microsoft.base.road' },
  { label: 'Dark', tilesetId: 'microsoft.base.darkgrey' },
] as const;

type TilesetId = (typeof basemaps)[number]['tilesetId'];

interface AzureTileLayer {
  readonly tilesetId: TilesetId;
  readonly url: string;
  readonly attributions: string[];
}

interface Viewport {
  readonly zoom: string;
  readonly bounds: string[];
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
    @if (subscriptionKey()) {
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
          [wolCenter]="paris"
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
  protected readonly paris = fromLonLat([2.35, 48.85]);
  protected readonly tileGrid = createXYZ({ minZoom: 1, maxZoom: 19, tileSize: 256 });
  protected readonly enteredKey = signal('');
  protected readonly subscriptionKey = signal('');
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
      this.subscriptionKey.set(key);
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
    this.subscriptionKey.set('');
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
    if (
      !bounds.length ||
      (this.viewport?.zoom === zoom && this.viewport.bounds.join('|') === bounds.join('|'))
    )
      return;

    this.viewport = { zoom, bounds };
    void this.loadViewport(this.viewport);
  }

  private async loadViewport({ zoom, bounds }: Viewport): Promise<void> {
    const key = this.subscriptionKey();
    if (!key) return;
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
      if (currentLayer?.tilesetId !== tilesetId) this.error.set(null);
      if (
        currentLayer?.tilesetId !== tilesetId ||
        !equals(currentLayer.attributions, attributions)
      ) {
        this.layers.set([
          {
            tilesetId,
            url: `${azureUrl('tile', key, tilesetId, { tileSize: '256' })}&zoom={z}&x={x}&y={y}`,
            attributions,
          },
        ]);
      }
    } catch {
      if (signal.aborted) return;
      controller.abort();
      this.layers.set([]);
      this.error.set(
        'Unable to load Azure Maps attribution. Check your subscription key and allowed origins.',
      );
    } finally {
      if (this.attributionRequest === controller) this.attributionRequest = undefined;
    }
  }
}
