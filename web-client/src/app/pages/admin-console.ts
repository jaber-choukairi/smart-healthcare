import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { DroitsCnam, FicheIntervention } from '../core/models';
import { SoapService } from '../core/soap.service';
import { messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { LibellePipe } from '../ui/libelle.pipe';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

@Component({
  selector: 'app-admin-console',
  imports: [FormsModule, RouterLink, Icone, LibellePipe, Message, PageHeader],
  template: `
    <app-page-header titre="Console d'administration"
      sousTitre="Testez les services de la plateforme : workflow d'alerte médicale et vérification des droits d'assurance." />

    <div class="grille-2">
      <section class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre"><app-icone nom="pouls" /> Simuler une alerte médicale</h2>
          <span class="source">REST orchestrateur</span>
        </div>
        <p class="aide" style="margin-bottom: 16px">
          Déclenche le workflow complet : couverture d'assurance (SOAP), réservation d'urgence (REST), puis fiche d'intervention.
        </p>

        <form (ngSubmit)="simuler()">
          <div class="champ">
            <label class="champ-etiquette" for="a-patient">Patient</label>
            <select id="a-patient" name="patient" [(ngModel)]="patientId">
              <option value="P001">P001 - Amine Ben Salah</option>
              <option value="P002">P002 - Sarra Trabelsi</option>
              <option value="P003">P003 - Karim Gharbi (droits suspendus)</option>
              <option value="P999">P999 - patient inconnu (test d'échec)</option>
            </select>
          </div>
          <div class="grille-form">
            <div class="champ">
              <label class="champ-etiquette" for="a-type">Type d'alerte</label>
              <select id="a-type" name="type" [(ngModel)]="type">
                @for (t of types; track t) { <option [value]="t">{{ t | libelle }}</option> }
              </select>
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="a-gravite">Gravité</label>
              <select id="a-gravite" name="gravite" [(ngModel)]="gravite">
                <option value="CRITIQUE">Critique (avec ambulance)</option>
                <option value="MODEREE">Modérée (sans ambulance)</option>
              </select>
            </div>
          </div>
          <div class="champ" style="margin-top: 14px">
            <label class="champ-etiquette" for="a-message">Message</label>
            <input id="a-message" name="message" [(ngModel)]="message">
          </div>
          <button type="submit" class="btn btn-primaire" [disabled]="simulationEnCours()">
            {{ simulationEnCours() ? 'Traitement…' : 'Déclencher l\\'alerte' }}
          </button>
        </form>

        @if (erreurSimulation()) {
          <div style="margin-top: 16px"><app-message type="erreur">{{ erreurSimulation() }}</app-message></div>
        }

        @if (fiche(); as f) {
          <h3 class="section-titre" style="margin-top: 24px">
            Résultat : fiche {{ f.id }}
            <span [class]="'badge statut-' + f.statut">{{ f.statut | libelle }}</span>
          </h3>
          <ol class="timeline">
            @for (e of f.etapes; track e.numero) {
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
          <a [routerLink]="['/medecin/alertes']" [queryParams]="{ fiche: f.id }">Ouvrir la fiche enrichie</a>
        }
      </section>

      <section class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre"><app-icone nom="bouclier" /> Vérifier des droits CNAM</h2>
          <span class="source">SOAP</span>
        </div>
        <p class="aide" style="margin-bottom: 16px">
          Appel direct de l'opération verifierDroitsCNAM par le navigateur, à travers la Gateway.
        </p>

        <form (ngSubmit)="verifier()">
          <div class="grille-form">
            <div class="champ">
              <label class="champ-etiquette" for="s-patient">Patient</label>
              <input id="s-patient" name="sp" [(ngModel)]="soapPatient">
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="s-cnam">Numéro CNAM</label>
              <input id="s-cnam" name="sc" [(ngModel)]="soapCnam">
            </div>
          </div>
          <div class="champ" style="margin-top: 14px">
            <label class="champ-etiquette" for="s-acte">Code acte</label>
            <select id="s-acte" name="sa" [(ngModel)]="soapActe">
              @for (a of actes; track a) { <option [value]="a">{{ a }}</option> }
            </select>
          </div>
          <button type="submit" class="btn btn-primaire" [disabled]="soapEnCours()">
            {{ soapEnCours() ? 'Vérification…' : 'Vérifier les droits' }}
          </button>
        </form>

        @if (erreurSoap()) {
          <div style="margin-top: 16px"><app-message type="erreur"><strong>SOAP Fault ou erreur :</strong> {{ erreurSoap() }}</app-message></div>
        }
        @if (droits(); as d) {
          <div style="margin-top: 16px">
            <app-message [type]="d.droitsOuverts ? 'succes' : 'avertissement'">
              <strong>{{ d.droitsOuverts ? 'Droits ouverts' : 'Droits non ouverts' }}</strong>
              <div>Régime : {{ d.regime }} - taux de remboursement : {{ d.tauxRemboursement }} %</div>
              <div>{{ d.motif }}</div>
            </app-message>
          </div>
        }
        <p class="aide" style="margin-top: 12px">
          Pour tester : P001 / 12345678 (droits ouverts), P003 / 34567890 (suspendus), P999 (SOAP Fault).
        </p>
      </section>
    </div>

    <section class="carte">
      <div class="carte-entete">
        <h2 class="carte-titre"><app-icone nom="serveur" /> Architecture de la plateforme</h2>
      </div>
      <div class="table-conteneur">
        <table>
          <thead><tr><th>Protocole</th><th>Service</th><th>Accès depuis le client</th></tr></thead>
          <tbody>
            <tr><td><span class="source">SOAP</span></td><td>Dossier patient et facturation d'assurance</td><td>/ws via la Gateway (administrateur)</td></tr>
            <tr><td><span class="source">REST</span></td><td>Portail patient et rendez-vous</td><td>/api/rendez-vous, /api/patients... via la Gateway</td></tr>
            <tr><td><span class="source">GraphQL</span></td><td>Tableau de bord médical</td><td>/graphql via la Gateway (personnel médical)</td></tr>
            <tr><td><span class="source">gRPC</span></td><td>Télémétrie et alertes en temps réel</td><td>Interne : converti en flux SSE par l'orchestrateur</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AdminConsolePage {
  private readonly api = inject(ApiService);
  private readonly soap = inject(SoapService);

  readonly types = ['TACHYCARDIE', 'BRADYCARDIE', 'DETRESSE_RESPIRATOIRE', 'FIEVRE_ELEVEE', 'HYPERTENSION_SEVERE'];
  readonly actes = ['C', 'CS', 'B', 'K', 'URG'];

  // Simulation d'alerte
  readonly patientId = signal('P001');
  readonly type = signal('TACHYCARDIE');
  readonly gravite = signal('CRITIQUE');
  readonly message = signal('Alerte simulée depuis la console');
  readonly fiche = signal<FicheIntervention | null>(null);
  readonly erreurSimulation = signal<string | null>(null);
  readonly simulationEnCours = signal(false);

  // Vérification SOAP
  readonly soapPatient = signal('P001');
  readonly soapCnam = signal('12345678');
  readonly soapActe = signal('URG');
  readonly droits = signal<DroitsCnam | null>(null);
  readonly erreurSoap = signal<string | null>(null);
  readonly soapEnCours = signal(false);

  simuler(): void {
    this.erreurSimulation.set(null);
    this.fiche.set(null);
    this.simulationEnCours.set(true);
    this.api.simulerAlerte({
      patientId: this.patientId(),
      type: this.type(),
      gravite: this.gravite(),
      message: this.message(),
      valeurMesuree: 0,
    }).subscribe({
      next: fiche => {
        this.simulationEnCours.set(false);
        this.fiche.set(fiche);
      },
      error: err => {
        this.simulationEnCours.set(false);
        this.erreurSimulation.set(messageErreur(err));
      },
    });
  }

  verifier(): void {
    this.erreurSoap.set(null);
    this.droits.set(null);
    this.soapEnCours.set(true);
    this.soap.verifierDroits(this.soapPatient(), this.soapCnam(), this.soapActe()).subscribe({
      next: d => {
        this.soapEnCours.set(false);
        this.droits.set(d);
      },
      error: err => {
        this.soapEnCours.set(false);
        this.erreurSoap.set(messageErreur(err));
      },
    });
  }
}
