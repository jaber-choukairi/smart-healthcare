import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertesService } from '../core/alertes.service';
import { ApiService } from '../core/api.service';
import { GraphqlService, Q_FICHE } from '../core/graphql.service';
import { FicheIntervention } from '../core/models';
import { anormale, messageErreur } from '../core/utils';

@Component({
  selector: 'app-medecin-alertes',
  imports: [DatePipe],
  template: `
    <h1>Alertes et interventions</h1>
    <p class="indicateur">
      <span class="point" [class.ok]="alertes.connecte()"></span>
      Flux en direct : {{ alertes.connecte() ? 'connecté' : 'déconnecté' }}
    </p>

    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }

    <div class="deux-colonnes">
      <div class="carte">
        <h2>Fiches d'intervention ({{ fiches().length }})</h2>
        <table>
          <thead><tr><th>Heure</th><th>Patient</th><th>Alerte</th><th>Statut</th></tr></thead>
          <tbody>
            @for (f of fiches(); track f.id) {
              <tr class="cliquable" [class.selectionnee]="selection()?.id === f.id" (click)="ouvrir(f.id)">
                <td>{{ f.creeLe | date: 'dd/MM HH:mm:ss' }}<br><span class="aide">{{ f.id }}</span></td>
                <td>{{ f.patientId }}</td>
                <td>
                  <span [class]="'badge gravite-' + f.alerte.gravite">{{ f.alerte.gravite.replace('GRAVITE_', '') }}</span>
                  {{ f.alerte.type }}
                  @if (f.urgence?.ambulanceDeclenchee) { <span class="badge risque-CRITIQUE">Ambulance</span> }
                </td>
                <td><span [class]="'badge statut-' + f.statut">{{ f.statut }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="aide">Aucune fiche pour le moment. Les nouvelles alertes apparaîtront ici en direct.</td></tr>
            }
          </tbody>
        </table>
      </div>

      <div>
        @if (chargementFiche()) { <p class="aide">Chargement de la fiche…</p> }
        @if (avertissements().length > 0) {
          <div class="avertissement">
            @for (a of avertissements(); track $index) { <div>{{ a }}</div> }
          </div>
        }

        @if (selection(); as s) {
          <div class="carte">
            <h2>Fiche {{ s.id }} <span [class]="'badge statut-' + s.statut">{{ s.statut }}</span></h2>
            <p class="aide">Créée le {{ s.creeLe | date: 'dd/MM/yyyy HH:mm:ss' }}</p>

            <h3>Alerte <span class="badge proto">gRPC</span></h3>
            <p>
              <span [class]="'badge gravite-' + s.alerte.gravite">{{ s.alerte.gravite.replace('GRAVITE_', '') }}</span>
              {{ s.alerte.type }} - valeur mesurée : {{ s.alerte.valeurMesuree }}
              <br><span class="aide">{{ s.alerte.message }}</span>
            </p>

            <h3>Couverture d'assurance <span class="badge proto">SOAP</span></h3>
            @if (s.couverture; as c) {
              <p>
                <span [class]="'badge ' + (c.droitsOuverts ? 'st-OK' : 'st-ECHEC')">{{ c.droitsOuverts ? 'Droits ouverts' : 'Droits non ouverts' }}</span>
                {{ c.regime }} - remboursement {{ c.tauxRemboursement }} %
                <br><span class="aide">{{ c.motif }}</span>
              </p>
            } @else {
              <p class="aide">Non disponible (étape en échec).</p>
            }

            <h3>Prise en charge <span class="badge proto">REST</span></h3>
            @if (s.urgence; as u) {
              <p>
                Rendez-vous {{ u.rendezVousId }} avec {{ u.medecinId }} le {{ u.date }} à {{ u.heure.slice(0, 5) }}
                @if (u.ambulanceDeclenchee) { <br><span class="badge risque-CRITIQUE">Ambulance déclenchée : {{ u.referenceAmbulance }}</span> }
                @else { <br><span class="aide">Pas d'ambulance (alerte non critique).</span> }
              </p>
            } @else {
              <p class="aide">Non disponible (étape en échec).</p>
            }

            <h3>Déroulement du workflow</h3>
            <table>
              <thead><tr><th>#</th><th>Étape</th><th>Protocole</th><th>Statut</th><th>Durée</th></tr></thead>
              <tbody>
                @for (e of s.etapes; track e.numero) {
                  <tr>
                    <td>{{ e.numero }}</td>
                    <td>{{ e.nom }}<br><span class="aide">{{ e.detail }}</span></td>
                    <td><span class="badge proto">{{ e.protocole }}</span></td>
                    <td><span [class]="'badge st-' + e.statut">{{ e.statut }}</span></td>
                    <td>{{ e.dureeMs }} ms</td>
                  </tr>
                }
              </tbody>
            </table>

            <h3>Dossier du patient <span class="badge proto">GraphQL</span></h3>
            @if (s.patient; as p) {
              <p>
                <strong>{{ p.prenom }} {{ p.nom }}</strong>, {{ p.age }} ans - {{ p.service }} - {{ p.pathologie }}
                <span [class]="'badge risque-' + p.niveauRisque">{{ p.niveauRisque }}</span>
              </p>
              @if (p.derniereConstante; as c) {
                <p>
                  Dernières constantes :
                  <span [class.valeur-anormale]="anormale(c, 'fc')">FC {{ c.frequenceCardiaque }}</span> -
                  <span [class.valeur-anormale]="anormale(c, 'spo2')">SpO2 {{ c.spo2 }} %</span> -
                  <span [class.valeur-anormale]="anormale(c, 'temp')">{{ c.temperature }} °C</span> -
                  <span [class.valeur-anormale]="anormale(c, 'tension')">TA {{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</span>
                </p>
              }
              <p class="aide">
                Traitement :
                @for (t of p.traitementEnCours; track t.nom) { {{ t.nom }} ({{ t.posologie }}); }
              </p>
            } @else {
              <p class="aide">Dossier clinique non trouvé pour ce patient.</p>
            }
          </div>
        } @else if (!chargementFiche()) {
          <div class="carte"><p class="aide">Sélectionnez une fiche pour afficher le détail enrichi.</p></div>
        }
      </div>
    </div>
  `,
})
export class MedecinAlertesPage implements OnInit {
  readonly alertes = inject(AlertesService);
  private readonly api = inject(ApiService);
  private readonly gql = inject(GraphqlService);
  private readonly route = inject(ActivatedRoute);

  readonly anormale = anormale;

  readonly historique = signal<FicheIntervention[]>([]);
  readonly selection = signal<FicheIntervention | null>(null);
  readonly chargementFiche = signal(false);
  readonly avertissements = signal<string[]>([]);
  readonly erreur = signal<string | null>(null);

  // Fiches reçues en direct + historique, sans doublon, la plus récente en premier
  readonly fiches = computed(() => {
    const vues = new Set<string>();
    const resultat: FicheIntervention[] = [];
    for (const f of [...this.alertes.nouvelles(), ...this.historique()]) {
      if (!vues.has(f.id)) {
        vues.add(f.id);
        resultat.push(f);
      }
    }
    return resultat;
  });

  constructor() {
    // Sur cette page, les alertes reçues sont considérées comme lues
    effect(() => {
      if (this.alertes.nonLues() > 0) {
        untracked(() => this.alertes.marquerLues());
      }
    });
  }

  ngOnInit(): void {
    this.api.interventions().subscribe({
      next: liste => this.historique.set(liste),
      error: err => this.erreur.set(messageErreur(err)),
    });
    const fiche = this.route.snapshot.queryParamMap.get('fiche');
    if (fiche) this.ouvrir(fiche);
  }

  ouvrir(id: string): void {
    this.chargementFiche.set(true);
    this.avertissements.set([]);
    this.gql.executer<{ ficheIntervention: FicheIntervention | null }>(Q_FICHE, { id }).subscribe({
      next: reponse => {
        this.chargementFiche.set(false);
        if (!reponse.data) {
          this.erreur.set(reponse.errors.join(' ; ') || 'Réponse GraphQL vide');
          return;
        }
        this.selection.set(reponse.data.ficheIntervention);
        this.avertissements.set(reponse.errors);
        if (!reponse.data.ficheIntervention) this.erreur.set(`Fiche ${id} introuvable (l'orchestrateur a peut-être redémarré).`);
      },
      error: err => {
        this.chargementFiche.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}