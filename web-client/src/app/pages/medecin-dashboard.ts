import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GraphqlService, Q_DASHBOARD } from '../core/graphql.service';
import { NiveauRisque, PatientClinique, Statistiques } from '../core/models';
import { anormale, initiales, messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { LibellePipe } from '../ui/libelle.pipe';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

interface DonneesDashboard {
  statistiques: Statistiques;
  patients: PatientClinique[];
}

@Component({
  selector: 'app-medecin-dashboard',
  imports: [FormsModule, RouterLink, Icone, LibellePipe, Message, PageHeader],
  template: `
    <app-page-header titre="Tableau de bord médical"
      sousTitre="Vue consolidée des patients suivis : filtrez par service, pathologie ou niveau de risque." />

    @if (erreur()) { <app-message type="avertissement">{{ erreur() }}</app-message> }

    @if (stats(); as s) {
      <section class="grille-stats">
        <article class="stat-carte">
          <span class="stat-icone"><app-icone nom="utilisateurs" /></span>
          <div>
            <div class="stat-valeur">{{ s.totalPatients }}</div>
            <div class="stat-libelle">Patients suivis</div>
          </div>
        </article>
        @for (r of s.parRisque; track r.niveauRisque) {
          <article [class]="'stat-carte stat-' + r.niveauRisque">
            <span class="stat-icone"><app-icone [nom]="r.niveauRisque === 'CRITIQUE' ? 'alerte' : 'pouls'" /></span>
            <div>
              <div class="stat-valeur">{{ r.nombre }}</div>
              <div class="stat-libelle">{{ r.niveauRisque | libelle }}</div>
              <div class="stat-sous">niveau de risque</div>
            </div>
          </article>
        }
      </section>
    }

    <div class="grille-2">
      <section class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre"><app-icone nom="loupe" /> Filtrer les patients</h2>
        </div>
        <form (ngSubmit)="charger()">
          <div class="grille-form">
            <div class="champ">
              <label class="champ-etiquette" for="f-service">Service hospitalier</label>
              <select id="f-service" name="service" [(ngModel)]="service">
                <option value="">Tous les services</option>
                @for (s of services; track s) { <option [value]="s">{{ s }}</option> }
              </select>
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="f-pathologie">Pathologie</label>
              <input id="f-pathologie" name="pathologie" [(ngModel)]="pathologie" placeholder="diab, bpco, asthme...">
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="f-risque">Niveau de risque</label>
              <select id="f-risque" name="risque" [(ngModel)]="risque">
                <option value="">Tous les niveaux</option>
                @for (r of risques; track r) { <option [value]="r">{{ r | libelle }}</option> }
              </select>
            </div>
          </div>
          <div class="boutons" style="margin-top: 16px">
            <button type="submit" class="btn btn-primaire" [disabled]="chargement()">Appliquer les filtres</button>
            <button type="button" class="btn btn-secondaire" (click)="reinitialiser()">Réinitialiser</button>
          </div>
        </form>
      </section>

      @if (stats(); as s) {
        <section class="carte">
          <div class="carte-entete">
            <h2 class="carte-titre"><app-icone nom="serveur" /> Répartition par service</h2>
          </div>
          <div class="barres">
            @for (x of s.parService; track x.service) {
              <div class="barre">
                <span>{{ x.service }}</span>
                <span class="barre-piste">
                  <span class="barre-remplissage" [style.width.%]="pourcentage(x.nombre, s.totalPatients)"></span>
                </span>
                <span class="barre-valeur">{{ x.nombre }}</span>
              </div>
            }
          </div>
        </section>
      }
    </div>

    <section class="carte">
      <div class="carte-entete">
        <h2 class="carte-titre">Patients <span class="compteur">{{ patients().length }}</span></h2>
        @if (chargement()) {
          <span class="chargement"><span class="spinner"></span> Chargement…</span>
        }
      </div>
      <div class="table-conteneur">
        <table>
          <thead>
            <tr>
              <th>Patient</th><th>Service</th><th>Pathologie</th><th>Risque</th>
              <th>FC</th><th>SpO2</th><th>Temp.</th><th>Tension</th>
            </tr>
          </thead>
          <tbody>
            @for (p of patients(); track p.id) {
              <tr [class.ligne-critique]="p.niveauRisque === 'CRITIQUE'">
                <td>
                  <a class="patient-lien" [routerLink]="['/medecin/patients', p.id]">
                    <span class="avatar petit">{{ initiales(p.prenom + ' ' + p.nom) }}</span>
                    <span>
                      <strong>{{ p.prenom }} {{ p.nom }}</strong>
                      <small>{{ p.age }} ans - {{ p.id }}</small>
                    </span>
                  </a>
                </td>
                <td>{{ p.service }}</td>
                <td>{{ p.pathologie }}</td>
                <td><span [class]="'badge risque-' + p.niveauRisque">{{ p.niveauRisque | libelle }}</span></td>
                @if (p.derniereConstante; as c) {
                  <td [class.anormal-texte]="anormale(c, 'fc')">{{ c.frequenceCardiaque }}</td>
                  <td [class.anormal-texte]="anormale(c, 'spo2')">{{ c.spo2 }} %</td>
                  <td [class.anormal-texte]="anormale(c, 'temp')">{{ c.temperature }} °C</td>
                  <td [class.anormal-texte]="anormale(c, 'tension')">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</td>
                } @else {
                  <td colspan="4" class="aide">Aucune mesure</td>
                }
              </tr>
            } @empty {
              <tr><td colspan="8"><div class="vide"><app-icone nom="loupe" /><span>Aucun patient ne correspond aux filtres.</span></div></td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>

    <details class="carte">
      <summary>Voir la requête GraphQL envoyée</summary>
      <pre class="requete" style="margin: 0; overflow: auto; font-size: .8rem">{{ requete }}</pre>
    </details>
  `,
})
export class MedecinDashboardPage implements OnInit {
  private readonly gql = inject(GraphqlService);

  readonly requete = Q_DASHBOARD;
  readonly anormale = anormale;
  readonly initiales = initiales;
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

  pourcentage(nombre: number, total: number): number {
    return total ? Math.round((nombre / total) * 100) : 0;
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
