import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GraphqlService, Q_PATIENT } from '../core/graphql.service';
import { ConstanteVitale, PatientClinique } from '../core/models';
import { anormale, initiales, messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { LibellePipe } from '../ui/libelle.pipe';
import { Message } from '../ui/message';

@Component({
  selector: 'app-medecin-patient',
  imports: [RouterLink, DatePipe, Icone, LibellePipe, Message],
  template: `
    <a class="lien-retour" routerLink="/medecin/dashboard"><app-icone nom="retour" /> Retour au tableau de bord</a>

    @if (erreur()) { <app-message type="erreur">{{ erreur() }}</app-message> }
    @if (avertissements().length > 0) {
      <app-message type="avertissement">
        <strong>Certaines données sont indisponibles pour le moment</strong>
        @for (a of avertissements(); track $index) { <div>{{ a }}</div> }
      </app-message>
    }

    @if (patient(); as p) {
      <section class="patient-hero">
        <span class="avatar grand">{{ initiales(p.prenom + ' ' + p.nom) }}</span>
        <div>
          <h1>{{ p.prenom }} {{ p.nom }}</h1>
          <p class="aide">{{ p.age }} ans - dossier {{ p.id }}</p>
          <div class="boutons">
            <span class="badge">{{ p.service }}</span>
            <span class="badge">{{ p.pathologie }}</span>
            <span [class]="'badge risque-' + p.niveauRisque">Risque {{ p.niveauRisque | libelle }}</span>
          </div>
        </div>
      </section>

      @if (derniere(p); as c) {
        <section class="vitals">
          <div class="vital" [class.anormal]="anormale(c, 'fc')">
            <span class="vital-libelle">Fréquence cardiaque</span>
            <span class="vital-valeur">{{ c.frequenceCardiaque }}<small>bpm</small></span>
          </div>
          <div class="vital" [class.anormal]="anormale(c, 'spo2')">
            <span class="vital-libelle">Saturation en oxygène</span>
            <span class="vital-valeur">{{ c.spo2 }}<small>%</small></span>
          </div>
          <div class="vital" [class.anormal]="anormale(c, 'temp')">
            <span class="vital-libelle">Température</span>
            <span class="vital-valeur">{{ c.temperature }}<small>°C</small></span>
          </div>
          <div class="vital" [class.anormal]="anormale(c, 'tension')">
            <span class="vital-libelle">Tension artérielle</span>
            <span class="vital-valeur">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}<small>mmHg</small></span>
          </div>
        </section>
      }

      <div class="colonnes">
        <div>
          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="pouls" /> Historique des constantes</h2>
              <span class="source">Données locales</span>
            </div>
            <div class="table-conteneur">
              <table>
                <thead><tr><th>Heure</th><th>FC</th><th>SpO2</th><th>Temp.</th><th>Tension</th></tr></thead>
                <tbody>
                  @for (c of p.constantesVitales; track $index) {
                    <tr>
                      <td>{{ c.horodatage | date: 'HH:mm' }}</td>
                      <td [class.anormal-texte]="anormale(c, 'fc')">{{ c.frequenceCardiaque }}</td>
                      <td [class.anormal-texte]="anormale(c, 'spo2')">{{ c.spo2 }} %</td>
                      <td [class.anormal-texte]="anormale(c, 'temp')">{{ c.temperature }} °C</td>
                      <td [class.anormal-texte]="anormale(c, 'tension')">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="ordonnance" /> Traitement en cours</h2>
              <span class="source">Données locales</span>
            </div>
            <div class="table-conteneur">
              <table>
                <thead><tr><th>Médicament</th><th>Posologie</th><th>Depuis</th></tr></thead>
                <tbody>
                  @for (t of p.traitementEnCours; track t.nom) {
                    <tr><td><strong>{{ t.nom }}</strong></td><td>{{ t.posologie }}</td><td>{{ t.depuis }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="bouclier" /> Historique de soins certifié</h2>
              <span class="source">SOAP</span>
            </div>
            @if (p.historiqueSoins) {
              <div class="table-conteneur">
                <table>
                  <thead><tr><th>Date</th><th>Acte</th><th>Total</th><th>Taux</th><th>Remboursé</th></tr></thead>
                  <tbody>
                    @for (a of p.historiqueSoins; track a.feuilleId) {
                      <tr>
                        <td>{{ a.dateEmission }}</td>
                        <td><strong>{{ a.codeActe }}</strong> - {{ a.libelle }}</td>
                        <td>{{ a.montantTotal }} DT</td>
                        <td>{{ a.tauxRemboursement }} %</td>
                        <td>{{ a.montantRembourse }} DT</td>
                      </tr>
                    } @empty {
                      <tr><td colspan="5"><div class="vide"><span>Aucun acte enregistré pour ce patient.</span></div></td></tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="aide">Indisponible pour le moment.</p>
            }
          </section>
        </div>

        <div>
          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="utilisateur" /> Coordonnées</h2>
              <span class="source">REST</span>
            </div>
            @if (p.contact; as c) {
              <dl class="infos" style="grid-template-columns: 1fr">
                <div><dt>Email</dt><dd>{{ c.email }}</dd></div>
                <div><dt>Téléphone</dt><dd>{{ c.telephone }}</dd></div>
                <div><dt>Adresse</dt><dd>{{ c.adresse }}</dd></div>
              </dl>
            } @else {
              <p class="aide">Aucune coordonnée disponible (patient inconnu du portail ou service indisponible).</p>
            }
          </section>

          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre"><app-icone nom="cloche" /> Alertes récentes</h2>
              <span class="source">Orchestrateur</span>
            </div>
            @if (p.alertes) {
              @for (a of p.alertes; track a.id) {
                <div [class]="'alerte-item bord-' + a.alerte.gravite">
                  <div class="alerte-tete">
                    <strong>{{ a.alerte.type | libelle }}</strong>
                    <span class="aide">{{ a.creeLe | date: 'dd/MM HH:mm' }}</span>
                  </div>
                  <p class="aide">{{ a.alerte.message }}</p>
                  <div class="boutons" style="margin-top: 8px">
                    <span [class]="'badge gravite-' + a.alerte.gravite">{{ a.alerte.gravite | libelle }}</span>
                    @if (a.urgence?.ambulanceDeclenchee) {
                      <span class="badge risque-CRITIQUE">Ambulance {{ a.urgence?.referenceAmbulance }}</span>
                    }
                    <a [routerLink]="['/medecin/alertes']" [queryParams]="{ fiche: a.id }">Voir la fiche</a>
                  </div>
                </div>
              } @empty {
                <div class="vide"><app-icone nom="valide" /><span>Aucune alerte récente.</span></div>
              }
            } @else {
              <p class="aide">Indisponible pour le moment.</p>
            }
          </section>
        </div>
      </div>

      <details class="carte">
        <summary>Voir la requête GraphQL unique qui a fourni toutes ces données</summary>
        <pre class="requete" style="margin: 0; overflow: auto; font-size: .8rem">{{ requete }}</pre>
      </details>
    } @else if (charge() && !erreur()) {
      <app-message type="erreur">Patient introuvable.</app-message>
    } @else if (!charge()) {
      <p class="chargement"><span class="spinner"></span> Chargement du dossier…</p>
    }
  `,
})
export class MedecinPatientPage implements OnInit {
  private readonly gql = inject(GraphqlService);
  private readonly route = inject(ActivatedRoute);

  readonly requete = Q_PATIENT;
  readonly anormale = anormale;
  readonly initiales = initiales;

  readonly patient = signal<PatientClinique | null>(null);
  readonly avertissements = signal<string[]>([]);
  readonly erreur = signal<string | null>(null);
  readonly charge = signal(false);

  derniere(p: PatientClinique): ConstanteVitale | null {
    return p.constantesVitales?.[0] ?? null;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.gql.executer<{ patient: PatientClinique | null }>(Q_PATIENT, { id }).subscribe({
      next: reponse => {
        this.charge.set(true);
        if (!reponse.data) {
          this.erreur.set(reponse.errors.join(' ; ') || 'Réponse GraphQL vide');
          return;
        }
        this.patient.set(reponse.data.patient);
        this.avertissements.set(reponse.errors); // erreurs partielles : le reste est affiché
      },
      error: err => {
        this.charge.set(true);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}
