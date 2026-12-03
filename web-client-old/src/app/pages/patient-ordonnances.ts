import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Ordonnance } from '../core/models';
import { messageErreur } from '../core/utils';

@Component({
  selector: 'app-patient-ordonnances',
  template: `
    <h1>Mes ordonnances</h1>
    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }

    @for (o of ordonnances(); track o.id) {
      <div class="carte">
        <h2>Ordonnance {{ o.id }}</h2>
        <p class="aide">Prescrite le {{ o.date }} par le médecin {{ o.medecinId }}</p>
        <table>
          <thead><tr><th>Médicament</th><th>Posologie</th><th>Durée</th></tr></thead>
          <tbody>
            @for (m of o.medicaments; track m.nom) {
              <tr><td>{{ m.nom }}</td><td>{{ m.posologie }}</td><td>{{ m.duree }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @empty {
      @if (!erreur()) { <p class="aide">Aucune ordonnance.</p> }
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