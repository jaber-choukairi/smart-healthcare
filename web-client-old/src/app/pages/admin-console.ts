import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { DroitsCnam, FicheIntervention } from '../core/models';
import { SoapService } from '../core/soap.service';
import { messageErreur } from '../core/utils';

@Component({
  selector: 'app-admin-console',
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Console d'administration</h1>

    <div class="deux-colonnes">
      <div class="carte">
        <h2>Simuler une alerte médicale <span class="badge proto">REST orchestrateur</span></h2>
        <p class="aide">Déclenche le workflow complet : SOAP (couverture), REST (urgence), puis fiche d'intervention.</p>
        <form (ngSubmit)="simuler()">
          <label>Patient
            <select name="patient" [(ngModel)]="patientId">
              <option value="P001">P001 - Amine Ben Salah</option>
              <option value="P002">P002 - Sarra Trabelsi</option>
              <option value="P003">P003 - Karim Gharbi (droits suspendus)</option>
              <option value="P999">P999 - patient inconnu (test d'échec)</option>
            </select>
          </label>
          <label>Type d'alerte
            <select name="type" [(ngModel)]="type">
              @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
            </select>
          </label>
          <label>Gravité
            <select name="gravite" [(ngModel)]="gravite">
              <option value="CRITIQUE">CRITIQUE (ambulance)</option>
              <option value="MODEREE">MODEREE (sans ambulance)</option>
            </select>
          </label>
          <label>Message <input name="message" [(ngModel)]="message"></label>
          <button type="submit" [disabled]="simulationEnCours()">Déclencher l'alerte</button>
        </form>

        @if (erreurSimulation()) { <p class="erreur">{{ erreurSimulation() }}</p> }
        @if (fiche(); as f) {
          <h3>Résultat : fiche {{ f.id }} <span [class]="'badge statut-' + f.statut">{{ f.statut }}</span></h3>
          <table>
            <thead><tr><th>#</th><th>Protocole</th><th>Statut</th><th>Détail</th></tr></thead>
            <tbody>
              @for (e of f.etapes; track e.numero) {
                <tr>
                  <td>{{ e.numero }}</td>
                  <td><span class="badge proto">{{ e.protocole }}</span></td>
                  <td><span [class]="'badge st-' + e.statut">{{ e.statut }}</span></td>
                  <td>{{ e.detail }}</td>
                </tr>
              }
            </tbody>
          </table>
          <p><a [routerLink]="['/medecin/alertes']" [queryParams]="{ fiche: f.id }">Ouvrir la fiche enrichie</a></p>
        }
      </div>

      <div class="carte">
        <h2>Vérifier des droits CNAM <span class="badge proto">SOAP</span></h2>
        <p class="aide">Appel direct de l'opération verifierDroitsCNAM par le navigateur, à travers la Gateway.</p>
        <form (ngSubmit)="verifier()">
          <label>Patient <input name="sp" [(ngModel)]="soapPatient"></label>
          <label>Numéro CNAM <input name="sc" [(ngModel)]="soapCnam"></label>
          <label>Code acte
            <select name="sa" [(ngModel)]="soapActe">
              @for (a of actes; track a) { <option [value]="a">{{ a }}</option> }
            </select>
          </label>
          <button type="submit" [disabled]="soapEnCours()">Vérifier</button>
        </form>

        @if (erreurSoap()) { <p class="erreur">SOAP Fault ou erreur : {{ erreurSoap() }}</p> }
        @if (droits(); as d) {
          <p>
            <span [class]="'badge ' + (d.droitsOuverts ? 'st-OK' : 'st-ECHEC')">{{ d.droitsOuverts ? 'Droits ouverts' : 'Droits non ouverts' }}</span>
            Régime : {{ d.regime }} - taux de remboursement : {{ d.tauxRemboursement }} %
            <br><span class="aide">{{ d.motif }}</span>
          </p>
        }
        <p class="aide">
          Pour tester : P001 / 12345678 (ouverts), P003 / 34567890 (suspendus), P999 (SOAP Fault).
        </p>
      </div>
    </div>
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