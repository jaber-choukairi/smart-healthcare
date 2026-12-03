import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <header class="page-header">
      <div>
        <h1>{{ titre() }}</h1>
        @if (sousTitre()) {
          <p>{{ sousTitre() }}</p>
        }
      </div>
      <div class="boutons">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeader {
  readonly titre = input.required<string>();
  readonly sousTitre = input('');
}
