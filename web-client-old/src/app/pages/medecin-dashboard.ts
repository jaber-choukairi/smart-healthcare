import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphqlService, Q_DASHBOARD } from '../core/graphql.service';
import { NiveauRisque, PatientClinique, Statistiques } from '../core/models';
import { anormale, messageErreur } from '../core/utils';

interface DonneesDashboard {
  statistiques: Statistiques;
  patients: PatientClinique[];
}

@Component({
  selector: 'app-medecin-dashboard',
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Tableau de bord médical</h1>

    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }

    @if (stats(); as s) {
      <div class="grille">
        <div class="carte stat">
          <div class="nombre">{{ s.totalPatients }}</div>
          <div class="aide">patients suivis</div>
        </div>
        @for (r of s.parRisque; track r.niveauRisque) {
          <div class="carte stat">
            <div class="nombre">{{ r.nombre }}</div>
            <span [class]="'badge risque-' + r.niveauRisque">{{ r.niveauRisque }}</span>
          </div>
        }
      </div>
      <p class="aide">
        Par service :
        @for (x of s.parService; track x.service) { <span class="badge">{{ x.service }} : {{ x.nombre }}</span> }
      </p>
    }

    <div class="carte">
      <h2>Filtrer les patients</h2>
      <form class="grille" (ngSubmit)="charger()">
        <label>Service hospitalier
          <select name="service" [(ngModel)]="service">
            <option value="">Tous</option>
            @for (s of services; track s) { <option [value]="s">{{ s }}</option> }
          </select>
        </label>
        <label>Pathologie (recherche partielle)
          <input name="pathologie" [(ngModel)]="pathologie" placeholder="diab, bpco, asthme...">
        </label>
        <label>Niveau de risque
          <select name="risque" [(ngModel)]="risque">
            <option value="">Tous</option>
            @for (r of risques; track r) { <option [value]="r">{{ r }}</option> }
          </select>
        </label>
        <div class="boutons">
          <button type="submit" [disabled]="chargement()">Appliquer</button>
          <button type="button" class="secondaire" (click)="reinitialiser()">Réinitialiser</button>
        </div>
      </form>
    </div>

    <div class="carte">
      <h2>Patients ({{ patients().length }})</h2>
      <table>
        <thead>
          <tr>
            <th>Patient</th><th>Service</th><th>Pathologie</th><th>Risque</th>
            <th>FC</th><th>SpO2</th><th>Temp.</th><th>Tension</th>
          </tr>
        </thead>
        <tbody>
          @for (p of patients(); track p.id) {
            <tr>
              <td>
                <a [routerLink]="['/medecin/patients', p.id]"><strong>{{ p.prenom }} {{ p.nom }}</strong></a>
                <br><span class="aide">{{ p.age }} ans - {{ p.id }}</span>
              </td>
              <td>{{ p.service }}</td>
              <td>{{ p.pathologie }}</td>
              <td><span [class]="'badge risque-' + p.niveauRisque">{{ p.niveauRisque }}</span></td>
              @if (p.derniereConstante; as c) {
                <td [class.valeur-anormale]="anormale(c, 'fc')">{{ c.frequenceCardiaque }}</td>
                <td [class.valeur-anormale]="anormale(c, 'spo2')">{{ c.spo2 }} %</td>
                <td [class.valeur-anormale]="anormale(c, 'temp')">{{ c.temperature }} °C</td>
                <td [class.valeur-anormale]="anormale(c, 'tension')">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</td>
              } @else {
                <td colspan="4" class="aide">Aucune mesure</td>
              }
            </tr>
          } @empty {
            <tr><td colspan="8" class="aide">Aucun patient ne correspond aux filtres.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <details class="carte">
      <summary>Voir la requête GraphQL envoyée</summary>
      <pre class="requete">{{ requete }}</pre>
    </details>
  `,
})
export class MedecinDashboardPage implements OnInit {
  private readonly gql = inject(GraphqlService);

  readonly requete = Q_DASHBOARD;
  readonly anormale = anormale;
  readonly services = ['Cardiologie', 'Endocrinologie', 'Médecine générale', 'Pneumologie'];
  readonly risques: NiveauRisque[] = ['CRITIQUE', 'ELEVE', 'MODERE', 'FAIBLE'];

  readonly service = signal('');
  readonly pathologie = signal('');
  readonly risque = signal('');

  readonly stats = signal<Statistiques | null>(null);
  readonly patients = signal<PatientClinique[]>([]);
  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    // Seuls les critères renseignés sont envoyés
    const filtre: Record<string, string> = {};
    if (this.service()) filtre['service'] = this.service();
    if (this.pathologie().trim()) filtre['pathologie'] = this.pathologie().trim();
    if (this.risque()) filtre['niveauRisque'] = this.risque();

    this.chargement.set(true);
    this.erreur.set(null);
    this.gql
      .executer<DonneesDashboard>(Q_DASHBOARD, { filtre: Object.keys(filtre).length ? filtre : null })
      .subscribe({
        next: reponse => {
          this.chargement.set(false);
          if (!reponse.data) {
            this.erreur.set(reponse.errors.join(' ; ') || 'Réponse GraphQL vide');
            return;
          }
          this.stats.set(reponse.data.statistiques);
          this.patients.set(reponse.data.patients);
          if (reponse.errors.length) this.erreur.set(reponse.errors.join(' ; '));
        },
        error: err => {
          this.chargement.set(false);
          this.erreur.set(messageErreur(err));
        },
      });
  }

  reinitialiser(): void {
    this.service.set('');
    this.pathologie.set('');
    this.risque.set('');
    this.charger();
  }
}