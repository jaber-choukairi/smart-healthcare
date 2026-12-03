import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Creneau, Medecin, RendezVous } from '../core/models';
import { dateLocale, messageErreur } from '../core/utils';

@Component({
  selector: 'app-patient-rendez-vous',
  imports: [FormsModule],
  template: `
    <h1>Mes rendez-vous</h1>

    @if (message()) { <p class="succes">{{ message() }}</p> }
    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }

    <div class="deux-colonnes">
      <div class="carte">
        <h2>{{ enEdition() ? 'Modifier le rendez-vous ' + enEdition()!.id : 'Prendre un rendez-vous' }}</h2>
        <form (ngSubmit)="valider()">
          <label>Médecin
            <select name="medecin" [ngModel]="medecinId()" (ngModelChange)="choisirMedecin($event)">
              <option value="">Choisir un médecin…</option>
              @for (m of medecins(); track m.id) {
                <option [value]="m.id">{{ m.nom }} ({{ m.specialite }})</option>
              }
            </select>
          </label>

          <label>Date
            <input type="date" name="date" [min]="aujourdhui" [ngModel]="date()" (ngModelChange)="choisirDate($event)">
          </label>

          @if (medecinId() && date()) {
            <p class="aide">Créneaux disponibles :</p>
            @if (creneaux().length === 0) {
              <p class="aide">Aucun créneau ce jour-là (week-end ou journée complète).</p>
            }
            <div class="creneaux">
              @for (c of creneaux(); track c.heure) {
                <button type="button" class="creneau" [class.choisi]="heure() === c.heure" (click)="heure.set(c.heure)">
                  {{ c.heure.slice(0, 5) }}
                </button>
              }
            </div>
          }

          <label>Motif
            <input name="motif" [(ngModel)]="motif" maxlength="200" placeholder="Consultation de suivi">
          </label>

          <div class="boutons">
            <button type="submit">{{ enEdition() ? 'Enregistrer la modification' : 'Confirmer le rendez-vous' }}</button>
            @if (enEdition()) {
              <button type="button" class="secondaire" (click)="annulerEdition()">Annuler la modification</button>
            }
          </div>
        </form>
      </div>

      <div class="carte">
        <h2>Historique et prochains rendez-vous</h2>
        @if (rendezVous().length === 0) {
          <p class="aide">Aucun rendez-vous.</p>
        } @else {
          <table>
            <thead>
              <tr><th>Date</th><th>Médecin</th><th>Statut</th><th></th></tr>
            </thead>
            <tbody>
              @for (r of rendezVous(); track r.id) {
                <tr>
                  <td>{{ r.date }}<br>{{ r.heure.slice(0, 5) }}</td>
                  <td>{{ nomMedecin(r.medecinId) }}<br><span class="aide">{{ r.motif }}</span></td>
                  <td>
                    <span [class]="'badge statut-' + r.statut">{{ r.statut }}</span>
                    @if (r.type === 'URGENCE') { <span class="badge risque-CRITIQUE">URGENCE</span> }
                  </td>
                  <td>
                    @if (r.statut === 'CONFIRME' && r.type === 'CONSULTATION') {
                      <div class="boutons">
                        <button type="button" class="secondaire petit" (click)="modifier(r)">Modifier</button>
                        <button type="button" class="danger petit" (click)="annuler(r)">Annuler</button>
                      </div>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
})
export class PatientRendezVousPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly patientId = this.auth.session()?.patientId ?? '';
  readonly aujourdhui = dateLocale(new Date());

  readonly medecins = signal<Medecin[]>([]);
  readonly rendezVous = signal<RendezVous[]>([]);
  readonly creneaux = signal<Creneau[]>([]);

  readonly medecinId = signal('');
  readonly date = signal('');
  readonly heure = signal('');
  readonly motif = signal('');
  readonly enEdition = signal<RendezVous | null>(null);

  readonly message = signal<string | null>(null);
  readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    this.api.medecins().subscribe({
      next: liste => this.medecins.set(liste),
      error: err => this.erreur.set(messageErreur(err)),
    });
    this.recharger();
  }

  nomMedecin(id: string): string {
    return this.medecins().find(m => m.id === id)?.nom ?? id;
  }

  recharger(): void {
    this.api.rendezVous(this.patientId).subscribe({
      next: liste => this.rendezVous.set(liste),
      error: err => this.erreur.set(messageErreur(err)),
    });
  }

  choisirMedecin(id: string): void {
    this.medecinId.set(id);
    this.heure.set('');
    this.chargerCreneaux();
  }

  choisirDate(date: string): void {
    this.date.set(date);
    this.heure.set('');
    this.chargerCreneaux();
  }

  chargerCreneaux(): void {
    if (!this.medecinId() || !this.date()) {
      this.creneaux.set([]);
      return;
    }
    this.erreur.set(null);
    this.api.creneaux(this.medecinId(), this.date()).subscribe({
      next: liste => this.creneaux.set(liste),
      error: err => {
        this.creneaux.set([]);
        this.erreur.set(messageErreur(err));
      },
    });
  }

  valider(): void {
    this.message.set(null);
    this.erreur.set(null);
    if (!this.medecinId() || !this.date() || !this.heure()) {
      this.erreur.set('Choisissez un médecin, une date et un créneau.');
      return;
    }

    const edition = this.enEdition();
    const appel = edition
      ? this.api.modifierRendezVous(edition.id, {
          medecinId: this.medecinId(), date: this.date(), heure: this.heure(), motif: this.motif(),
        })
      : this.api.creerRendezVous({
          patientId: this.patientId, medecinId: this.medecinId(), date: this.date(),
          heure: this.heure(), motif: this.motif(),
        });

    appel.subscribe({
      next: rdv => {
        this.message.set(edition ? `Rendez-vous ${rdv.id} modifié.` : `Rendez-vous ${rdv.id} confirmé.`);
        this.annulerEdition();
        this.recharger();
      },
      error: err => {
        this.erreur.set(messageErreur(err));
        this.chargerCreneaux();
      },
    });
  }

  modifier(rdv: RendezVous): void {
    this.message.set(null);
    this.erreur.set(null);
    this.enEdition.set(rdv);
    this.medecinId.set(rdv.medecinId);
    this.date.set(rdv.date);
    this.heure.set('');
    this.motif.set(rdv.motif ?? '');
    this.chargerCreneaux();
  }

  annulerEdition(): void {
    this.enEdition.set(null);
    this.medecinId.set('');
    this.date.set('');
    this.heure.set('');
    this.motif.set('');
    this.creneaux.set([]);
  }

  annuler(rdv: RendezVous): void {
    if (!confirm(`Annuler le rendez-vous du ${rdv.date} à ${rdv.heure.slice(0, 5)} ?`)) return;
    this.message.set(null);
    this.erreur.set(null);
    this.api.annulerRendezVous(rdv.id).subscribe({
      next: () => {
        this.message.set(`Rendez-vous ${rdv.id} annulé.`);
        this.recharger();
      },
      error: err => this.erreur.set(messageErreur(err)),
    });
  }
}