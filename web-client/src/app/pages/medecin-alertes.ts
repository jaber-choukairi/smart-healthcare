import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertesService } from '../core/alertes.service';
import { ApiService } from '../core/api.service';
import { GraphqlService, Q_FICHE } from '../core/graphql.service';
import { FicheIntervention } from '../core/models';
import { anormale, messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { LibellePipe } from '../ui/libelle.pipe';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

@Component({
  selector: 'app-medecin-alertes',
  imports: [DatePipe, Icone, LibellePipe, Message, PageHeader],
  template: `
    <app-page-header titre="Alertes et interventions"
      sousTitre="Les alertes des patients suivis à domicile, traitées automatiquement par la plateforme.">
      <span class="pastille" [class.pastille-ok]="alertes.connecte()">
        <span class="point"></span>
        Flux en direct {{ alertes.connecte() ? 'connecté' : 'déconnecté' }}
      </span>
    </app-page-header>

    @if (erreur()) { <app-message type="erreur">{{ erreur() }}</app-message> }

    <div class="colonnes">
      <section class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre">Fiches d'intervention <span class="compteur">{{ fiches().length }}</span></h2>
        </div>
        <ul class="liste-fiches">
          @for (f of fiches(); track f.id) {
            <li>
              <button type="button" [class]="'fiche-item bord-' + f.alerte.gravite"
                      [class.selectionnee]="selection()?.id === f.id" (click)="ouvrir(f.id)">
                <div class="fiche-tete">
                  <strong>{{ f.alerte.type | libelle }}</strong>
                  <span class="aide">{{ f.creeLe | date: 'dd/MM HH:mm:ss' }}</span>
                </div>
                <div class="aide">Patient {{ f.patientId }} - {{ f.id }}</div>
                <div class="fiche-pied">
                  <span [class]="'badge gravite-' + f.alerte.gravite">{{ f.alerte.gravite | libelle }}</span>
                  <span [class]="'badge statut-' + f.statut">{{ f.statut | libelle }}</span>
                  @if (f.urgence?.ambulanceDeclenchee) { <span class="badge risque-CRITIQUE">Ambulance</span> }
                </div>
              </button>
            </li>
          } @empty {
            <li class="vide">
              <app-icone nom="cloche" />
              <span>Aucune fiche pour le moment. Les nouvelles alertes apparaîtront ici en direct.</span>
            </li>
          }
        </ul>
      </section>

      <div>
        @if (chargementFiche()) {
          <p class="chargement"><span class="spinner"></span> Chargement de la fiche…</p>
        }
        @if (avertissements().length > 0) {
          <app-message type="avertissement">
            @for (a of avertissements(); track $index) { <div>{{ a }}</div> }
          </app-message>
        }

        @if (selection(); as s) {
          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="ordonnance" /> Fiche {{ s.id }}</h2>
              <span [class]="'badge statut-' + s.statut">{{ s.statut | libelle }}</span>
            </div>
            <p class="aide">Créée le {{ s.creeLe | date: 'dd/MM/yyyy à HH:mm:ss' }}</p>

            <h3 class="section-titre">Alerte <span class="source">gRPC</span></h3>
            <p>
              <span [class]="'badge gravite-' + s.alerte.gravite">{{ s.alerte.gravite | libelle }}</span>
              <strong> {{ s.alerte.type | libelle }}</strong> - valeur mesurée : {{ s.alerte.valeurMesuree }}
            </p>
            <p class="aide">{{ s.alerte.message }}</p>

            <h3 class="section-titre">Couverture d'assurance <span class="source">SOAP</span></h3>
            @if (s.couverture; as c) {
              <p>
                <span [class]="'badge ' + (c.droitsOuverts ? 'st-OK' : 'st-ECHEC')">
                  {{ c.droitsOuverts ? 'Droits ouverts' : 'Droits non ouverts' }}
                </span>
                {{ c.regime }} - remboursement {{ c.tauxRemboursement }} %
              </p>
              <p class="aide">{{ c.motif }}</p>
            } @else {
              <p class="aide">Non disponible (étape en échec).</p>
            }

            <h3 class="section-titre">Prise en charge <span class="source">REST</span></h3>
            @if (s.urgence; as u) {
              <p>Rendez-vous <strong>{{ u.rendezVousId }}</strong> avec {{ u.medecinId }} le {{ u.date }} à {{ u.heure.slice(0, 5) }}</p>
              @if (u.ambulanceDeclenchee) {
                <p><span class="badge risque-CRITIQUE">Ambulance déclenchée : {{ u.referenceAmbulance }}</span></p>
              } @else {
                <p class="aide">Pas d'ambulance (alerte non critique).</p>
              }
            } @else {
              <p class="aide">Non disponible (étape en échec).</p>
            }
          </section>

          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="console" /> Déroulement du workflow</h2>
            </div>
            <ol class="timeline">
              @for (e of s.etapes; track e.numero) {
                <li [class]="'timeline-item etape-' + e.statut">
                  <span class="timeline-point">{{ e.numero }}</span>
                  <div class="timeline-corps">
                    <div class="timeline-titre">{{ e.nom }} <span class="source">{{ e.protocole }}</span></div>
                    <div class="aide">{{ e.detail }}</div>
                  </div>
                  <span class="timeline-duree">{{ e.dureeMs }} ms</span>
                </li>
              }
            </ol>
          </section>

          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="utilisateur" /> Dossier du patient</h2>
              <span class="source">GraphQL</span>
            </div>
            @if (s.patient; as p) {
              <p>
                <strong>{{ p.prenom }} {{ p.nom }}</strong>, {{ p.age }} ans
                <span [class]="'badge risque-' + p.niveauRisque">Risque {{ p.niveauRisque | libelle }}</span>
              </p>
              <p class="aide">{{ p.service }} - {{ p.pathologie }}</p>

              @if (p.derniereConstante; as c) {
                <h3 class="section-titre">Dernières constantes</h3>
                <div class="vitals">
                  <div class="vital" [class.anormal]="anormale(c, 'fc')">
                    <span class="vital-libelle">Fréq. cardiaque</span>
                    <span class="vital-valeur">{{ c.frequenceCardiaque }}<small>bpm</small></span>
                  </div>
                  <div class="vital" [class.anormal]="anormale(c, 'spo2')">
                    <span class="vital-libelle">SpO2</span>
                    <span class="vital-valeur">{{ c.spo2 }}<small>%</small></span>
                  </div>
                  <div class="vital" [class.anormal]="anormale(c, 'temp')">
                    <span class="vital-libelle">Température</span>
                    <span class="vital-valeur">{{ c.temperature }}<small>°C</small></span>
                  </div>
                  <div class="vital" [class.anormal]="anormale(c, 'tension')">
                    <span class="vital-libelle">Tension</span>
                    <span class="vital-valeur">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</span>
                  </div>
                </div>
              }

              <h3 class="section-titre">Traitement en cours</h3>
              <ul>
                @for (t of p.traitementEnCours; track t.nom) {
                  <li><strong>{{ t.nom }}</strong> <span class="aide">- {{ t.posologie }}</span></li>
                }
              </ul>
            } @else {
              <p class="aide">Dossier clinique non trouvé pour ce patient.</p>
            }
          </section>
        } @else if (!chargementFiche()) {
          <section class="carte">
            <div class="vide">
              <app-icone nom="ordonnance" />
              <span>Sélectionnez une fiche pour afficher son détail enrichi.</span>
            </div>
          </section>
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
    // Ouvre la fiche indiquée dans l'adresse (?fiche=...), y compris depuis une notification
    this.route.queryParamMap.subscribe(params => {
      const fiche = params.get('fiche');
      if (fiche) this.ouvrir(fiche);
    });
  }

  ouvrir(id: string): void {
    this.chargementFiche.set(true);
    this.avertissements.set([]);
    this.erreur.set(null);
    this.gql.executer<{ ficheIntervention: FicheIntervention | null }>(Q_FICHE, { id }).subscribe({
      next: reponse => {
        this.chargementFiche.set(false);
        if (!reponse.data) {
          this.erreur.set(reponse.errors.join(' ; ') || 'Réponse GraphQL vide');
          return;
        }
        this.selection.set(reponse.data.ficheIntervention);
        this.avertissements.set(reponse.errors);
        if (!reponse.data.ficheIntervention) {
          this.erreur.set(`Fiche ${id} introuvable (l'orchestrateur a peut-être redémarré).`);
        }
      },
      error: err => {
        this.chargementFiche.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}
