import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Creneau, Medecin, RendezVous } from '../core/models';
import { dateLocale, jourMois, messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { LibellePipe } from '../ui/libelle.pipe';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

@Component({
  selector: 'app-patient-rendez-vous',
  imports: [FormsModule, Icone, LibellePipe, Message, PageHeader],
  template: `
    <app-page-header titre="Mes rendez-vous" sousTitre="Réservez, modifiez ou annulez vos consultations en quelques clics." />

    @if (message()) { <app-message type="succes">{{ message() }}</app-message> }
    @if (erreur()) { <app-message type="erreur">{{ erreur() }}</app-message> }

    <div class="colonnes">
      <section class="carte">
        <div class="carte-entete">
          <h2 class="carte-titre">
            <app-icone [nom]="enEdition() ? 'modifier' : 'plus'" />
            {{ enEdition() ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous' }}
          </h2>
          @if (enEdition()) {
            <span class="badge">{{ enEdition()!.id }}</span>
          }
        </div>

        <form (ngSubmit)="valider()">
          <div class="etape">
            <span class="etape-num">1</span>
            <div class="etape-corps champ">
              <label class="champ-etiquette" for="medecin">Médecin</label>
              <select id="medecin" name="medecin" [ngModel]="medecinId()" (ngModelChange)="choisirMedecin($event)">
                <option value="">Choisir un médecin…</option>
                @for (m of medecins(); track m.id) {
                  <option [value]="m.id">{{ m.nom }} ({{ m.specialite }})</option>
                }
              </select>
            </div>
          </div>

          <div class="etape">
            <span class="etape-num">2</span>
            <div class="etape-corps champ">
              <label class="champ-etiquette" for="date">Date</label>
              <input id="date" type="date" name="date" [min]="aujourdhui" [ngModel]="date()" (ngModelChange)="choisirDate($event)">
            </div>
          </div>

          <div class="etape">
            <span class="etape-num">3</span>
            <div class="etape-corps champ">
              <span class="champ-etiquette">Créneau</span>
              @if (!medecinId() || !date()) {
                <p class="aide">Choisissez d'abord un médecin et une date.</p>
              } @else if (creneaux().length === 0) {
                <p class="aide">Aucun créneau disponible ce jour-là (week-end ou journée complète).</p>
              } @else {
                <div class="creneaux">
                  @for (c of creneaux(); track c.heure) {
                    <button type="button" class="creneau" [class.choisi]="heure() === c.heure" (click)="heure.set(c.heure)">
                      {{ c.heure.slice(0, 5) }}
                    </button>
                  }
                </div>
              }
            </div>
          </div>

          <div class="etape">
            <span class="etape-num">4</span>
            <div class="etape-corps champ">
              <label class="champ-etiquette" for="motif">Motif (facultatif)</label>
              <input id="motif" name="motif" [(ngModel)]="motif" maxlength="200" placeholder="Consultation de suivi">
            </div>
          </div>

          @if (medecinId() && date() && heure()) {
            <p class="recap">{{ nomMedecin(medecinId()) }} - {{ date() }} à {{ heure().slice(0, 5) }}</p>
          }

          <div class="boutons">
            <button type="submit" class="btn btn-primaire">
              {{ enEdition() ? 'Enregistrer la modification' : 'Confirmer le rendez-vous' }}
            </button>
            @if (enEdition()) {
              <button type="button" class="btn btn-secondaire" (click)="annulerEdition()">Annuler la modification</button>
            }
          </div>
        </form>
      </section>

      <div>
        <section class="carte">
          <div class="carte-entete">
            <h2 class="carte-titre"><app-icone nom="calendrier" /> À venir <span class="compteur">{{ aVenir().length }}</span></h2>
          </div>
          <ul class="liste-rdv">
            @for (r of aVenir(); track r.id) {
              <li class="rdv">
                <div class="rdv-date">
                  <strong>{{ jourMois(r.date).jour }}</strong>
                  <span>{{ jourMois(r.date).mois }}</span>
                </div>
                <div class="rdv-infos">
                  <strong>{{ nomMedecin(r.medecinId) }}</strong>
                  <span class="aide">{{ r.heure.slice(0, 5) }} - {{ r.motif || 'Sans motif' }}</span>
                </div>
                <div class="rdv-etat">
                  @if (r.type === 'URGENCE') { <span class="badge risque-CRITIQUE">Urgence</span> }
                  <span [class]="'badge statut-' + r.statut">{{ r.statut | libelle }}</span>
                </div>
                @if (r.type === 'CONSULTATION') {
                  <div class="rdv-actions">
                    <button type="button" class="btn-icone" (click)="modifier(r)" title="Modifier" aria-label="Modifier">
                      <app-icone nom="modifier" />
                    </button>
                    <button type="button" class="btn-icone danger" (click)="annuler(r)" title="Annuler" aria-label="Annuler">
                      <app-icone nom="corbeille" />
                    </button>
                  </div>
                }
              </li>
            } @empty {
              <li class="vide"><app-icone nom="calendrier" /><span>Aucun rendez-vous à venir.</span></li>
            }
          </ul>
        </section>

        @if (passes().length > 0) {
          <section class="carte">
            <div class="carte-entete">
              <h2 class="carte-titre">Historique <span class="compteur">{{ passes().length }}</span></h2>
            </div>
            <ul class="liste-rdv">
              @for (r of passes(); track r.id) {
                <li class="rdv">
                  <div class="rdv-date">
                    <strong>{{ jourMois(r.date).jour }}</strong>
                    <span>{{ jourMois(r.date).mois }}</span>
                  </div>
                  <div class="rdv-infos">
                    <strong>{{ nomMedecin(r.medecinId) }}</strong>
                    <span class="aide">{{ r.heure.slice(0, 5) }} - {{ r.motif || 'Sans motif' }}</span>
                  </div>
                  <div class="rdv-etat">
                    <span [class]="'badge statut-' + r.statut">{{ r.statut | libelle }}</span>
                  </div>
                </li>
              }
            </ul>
          </section>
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
  readonly jourMois = jourMois;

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

  // Rendez-vous confirmés à partir d'aujourd'hui, et tout le reste (passés ou annulés)
  readonly aVenir = computed(() =>
    this.rendezVous().filter(r => r.statut === 'CONFIRME' && r.date >= this.aujourdhui));
  readonly passes = computed(() =>
    this.rendezVous().filter(r => !(r.statut === 'CONFIRME' && r.date >= this.aujourdhui)));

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
