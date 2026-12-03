import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToastService } from '../core/toast.service';
import { Icone } from './icone';

@Component({
  selector: 'app-toasts',
  imports: [RouterLink, Icone],
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of service.toasts(); track t.id) {
        <div [class]="'toast toast-' + t.type" role="status">
          <app-icone [nom]="t.type === 'succes' ? 'valide' : t.type === 'info' ? 'info' : 'alerte'" />
          <div class="toast-corps">
            <strong>{{ t.titre }}</strong>
            @if (t.texte) { <span>{{ t.texte }}</span> }
            @if (t.ficheId) {
              <a [routerLink]="['/medecin/alertes']" [queryParams]="{ fiche: t.ficheId }" (click)="service.fermer(t.id)">
                Voir la fiche
              </a>
            }
          </div>
          <button type="button" class="btn-icone" (click)="service.fermer(t.id)" aria-label="Fermer">
            <app-icone nom="fermer" />
          </button>
        </div>
      }
    </div>
  `,
})
export class Toasts {
  readonly service = inject(ToastService);
}
