import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Ordonnance } from '../core/models';
import { messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

@Component({
  selector: 'app-patient-ordonnances',
  imports: [Icone, Message, PageHeader],
  template: `
    <app-page-header titre="Mes ordonnances" [sousTitre]="ordonnances().length + ' ordonnance(s) enregistrée(s)'" />

    @if (erreur()) { <app-message type="erreur">{{ erreur() }}</app-message> }

    @for (o of ordonnances(); track o.id) {
      <article class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre"><app-icone nom="ordonnance" /> Ordonnance {{ o.id }}</h2>
          <span class="aide">Prescrite le {{ o.date }} par le médecin {{ o.medecinId }}</span>
        </div>
        <div class="table-conteneur">
          <table>
            <thead><tr><th>Médicament</th><th>Posologie</th><th>Durée</th></tr></thead>
            <tbody>
              @for (m of o.medicaments; track m.nom) {
                <tr><td><strong>{{ m.nom }}</strong></td><td>{{ m.posologie }}</td><td>{{ m.duree }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </article>
    } @empty {
      @if (!erreur()) {
        <div class="carte vide"><app-icone nom="ordonnance" /><span>Aucune ordonnance pour le moment.</span></div>
      }
    }
  `,
})
export class PatientOrdonnancesPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly ordonnances = signal<Ordonnance[]>([]);
  readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.auth.session()?.patientId;
    if (!id) {
      this.erreur.set('Aucun dossier patient lié à ce compte.');
      return;
    }
    this.api.ordonnances(id).subscribe({
      next: liste => this.ordonnances.set(liste),
      error: err => this.erreur.set(messageErreur(err)),
    });
  }
}
