import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { GraphqlService, Q_PATIENT } from '../core/graphql.service';
import { PatientClinique } from '../core/models';
import { anormale, messageErreur } from '../core/utils';

@Component({
  selector: 'app-medecin-patient',
  imports: [RouterLink, DatePipe],
  template: `
    <p><a routerLink="/medecin/dashboard">&larr; Retour au tableau de bord</a></p>

    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }
    @if (avertissements().length > 0) {
      <div class="avertissement">
        <strong>Certaines données sont indisponibles :</strong>
        @for (a of avertissements(); track $index) { <div>{{ a }}</div> }
      </div>
    }

    @if (patient(); as p) {
      <h1>
        {{ p.prenom }} {{ p.nom }}
        <span [class]="'badge risque-' + p.niveauRisque">{{ p.niveauRisque }}</span>
      </h1>
      <p class="aide">{{ p.age }} ans - {{ p.service }} - {{ p.pathologie }} - identifiant {{ p.id }}</p>

      <div class="deux-colonnes">
        <div>
          <div class="carte">
            <h2>Constantes vitales <span class="badge proto">Données locales</span></h2>
            <table>
              <thead><tr><th>Heure</th><th>FC</th><th>SpO2</th><th>Temp.</th><th>Tension</th></tr></thead>
              <tbody>
                @for (c of p.constantesVitales; track $index) {
                  <tr>
                    <td>{{ c.horodatage | date: 'HH:mm' }}</td>
                    <td [class.valeur-anormale]="anormale(c, 'fc')">{{ c.frequenceCardiaque }}</td>
                    <td [class.valeur-anormale]="anormale(c, 'spo2')">{{ c.spo2 }} %</td>
                    <td [class.valeur-anormale]="anormale(c, 'temp')">{{ c.temperature }} °C</td>
                    <td [class.valeur-anormale]="anormale(c, 'tension')">{{ c.tensionSystolique }}/{{ c.tensionDiastolique }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="carte">
            <h2>Traitement en cours <span class="badge proto">Données locales</span></h2>
            <table>
              <thead><tr><th>Médicament</th><th>Posologie</th><th>Depuis</th></tr></thead>
              <tbody>
                @for (t of p.traitementEnCours; track t.nom) {
                  <tr><td>{{ t.nom }}</td><td>{{ t.posologie }}</td><td>{{ t.depuis }}</td></tr>
                }
              </tbody>
            </table>
          </div>

          <div class="carte">
            <h2>Historique de soins certifié <span class="badge proto">SOAP</span></h2>
            @if (p.historiqueSoins) {
              <table>
                <thead><tr><th>Date</th><th>Acte</th><th>Total</th><th>Taux</th><th>Remboursé</th></tr></thead>
                <tbody>
                  @for (a of p.historiqueSoins; track a.feuilleId) {
                    <tr>
                      <td>{{ a.dateEmission }}</td>
                      <td>{{ a.codeActe }} - {{ a.libelle }}</td>
                      <td>{{ a.montantTotal }} DT</td>
                      <td>{{ a.tauxRemboursement }} %</td>
                      <td>{{ a.montantRembourse }} DT</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="aide">Aucun acte enregistré pour ce patient.</td></tr>
                  }
                </tbody>
              </table>
            } @else {
              <p class="aide">Indisponible pour le moment.</p>
            }
          </div>
        </div>

        <div>
          <div class="carte">
            <h2>Coordonnées <span class="badge proto">REST</span></h2>
            @if (p.contact; as c) {
              <p>Email : {{ c.email }}</p>
              <p>Téléphone : {{ c.telephone }}</p>
              <p>Adresse : {{ c.adresse }}</p>
            } @else {
              <p class="aide">Aucune coordonnée disponible (patient inconnu du portail ou service indisponible).</p>
            }
          </div>

          <div class="carte">
            <h2>Alertes et interventions <span class="badge proto">Orchestrateur</span></h2>
            @if (p.alertes) {
              @for (a of p.alertes; track a.id) {
                <p>
                  <span [class]="'badge gravite-' + a.alerte.gravite">{{ a.alerte.gravite.replace('GRAVITE_', '') }}</span>
                  {{ a.alerte.type }} - {{ a.creeLe | date: 'dd/MM HH:mm' }}
                  <br><span class="aide">{{ a.alerte.message }}</span>
                  <br>
                  @if (a.urgence?.ambulanceDeclenchee) { <span class="badge risque-CRITIQUE">Ambulance {{ a.urgence?.referenceAmbulance }}</span> }
                  <a [routerLink]="['/medecin/alertes']" [queryParams]="{ fiche: a.id }">Voir la fiche</a>
                </p>
              } @empty {
                <p class="aide">Aucune alerte récente.</p>
              }
            } @else {
              <p class="aide">Indisponible pour le moment.</p>
            }
          </div>
        </div>
      </div>

      <details class="carte">
        <summary>Voir la requête GraphQL unique qui a fourni toutes ces données</summary>
        <pre class="requete">{{ requete }}</pre>
      </details>
    } @else if (charge() && !erreur()) {
      <p class="erreur">Patient introuvable.</p>
    }
  `,
})
export class MedecinPatientPage implements OnInit {
  private readonly gql = inject(GraphqlService);
  private readonly route = inject(ActivatedRoute);

  readonly requete = Q_PATIENT;
  readonly anormale = anormale;

  readonly patient = signal<PatientClinique | null>(null);
  readonly avertissements = signal<string[]>([]);
  readonly erreur = signal<string | null>(null);
  readonly charge = signal(false);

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