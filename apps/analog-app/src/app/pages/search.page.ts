import { Component, computed } from '@angular/core';
import { injectLoad, FormAction } from '@analogjs/router/signals';

import type { load } from './search.server';

@Component({
  selector: 'analogjs-search-page',
  standalone: true,
  imports: [FormAction],
  template: `
    <h3>Search</h3>

    <form method="get">
      <div>
        <label for="search"> Search </label>
        <input type="text" name="search" [value]="searchTerm()" />
      </div>

      <button class="button" type="submit">Submit</button>
    </form>

    @if (searchTerm()) {
      <p>Search Term: {{ searchTerm() }}</p>
    }
  `,
})
export default class NewsletterComponent {
  loader = injectLoad<typeof load>();
  searchTerm = computed(() => this.loader().searchTerm);
}
