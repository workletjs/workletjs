import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { map } from 'rxjs';

import { EXAMPLE_CATALOG } from '@workletjs/docs-examples/catalog';

const collator = new Intl.Collator('en', { sensitivity: 'base' });
const examples = [...EXAMPLE_CATALOG].sort(
  (first, second) =>
    collator.compare(first.title, second.title) ||
    collator.compare(first.componentTitle, second.componentTitle) ||
    collator.compare(first.id, second.id),
);

@Component({
  selector: 'wol-docs-examples-catalog',
  imports: [RouterLink],
  templateUrl: './examples-catalog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamplesCatalogComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly routeQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('q') ?? '')),
    { requireSync: true },
  );

  protected readonly searchText = linkedSignal(this.routeQuery);
  protected readonly matchingExamples = computed(() => {
    const query = this.searchText().trim().toLowerCase();

    return query
      ? examples.filter(
          ({ title, componentTitle }) =>
            title.toLowerCase().includes(query) || componentTitle.toLowerCase().includes(query),
        )
      : examples;
  });

  protected updateSearch(value: string): void {
    this.searchText.set(value);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: value.trim() ? value : null },
      replaceUrl: true,
    });
  }
}
