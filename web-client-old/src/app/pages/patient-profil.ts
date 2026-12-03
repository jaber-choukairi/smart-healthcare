import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { PatientProfil } from '../core/models';
import { messageErreur } from '../core/utils';

@Component({
  selector: 'app-patient-profil',
  imports: [FormsModule],
  template: `
    <h1>Mon profil</h1>
    @if (message()) { <p class="succes">{{ message() }}</p> }
    @if (erreur()) { <p class="erreur">{{ erreur() }}</p> }

    @if (profil(); as p) {
      <div class="deux-colonnes">
        <div class="carte">
          <h2>Identité</h2>
          <p><strong>{{ p.prenom }} {{ p.nom }}</strong></p>
          <p class="aide">Né(e) le {{ p.dateNaissance }} - identifiant {{ p.id }}</p>
        </div>

        <div class="carte">
          <h2>Mes coordonnées</h2>
          <form (ngSubmit)="enregistrer()">
            <label>Email <input type="email" name="email" [(ngModel)]="email"></label>
            <label>Téléphone <input name="telephone" [(ngModel)]="telephone" placeholder="+216 20 123 456"></label>
            <label>Adresse <input name="adresse" [(ngModel)]="adresse"></label>
            <button type="submit">Enregistrer</button>
          </form>
        </div>
      </div>
    }
  `,
})
export class PatientProfilPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly profil = signal<PatientProfil | null>(null);
  readonly email = signal('');
  readonly telephone = signal('');
  readonly adresse = signal('');
  readonly message = signal<string | null>(null);
  readonly erreur = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.auth.session()?.patientId;
    if (!id) {
      this.erreur.set('Aucun dossier patient lié à ce compte.');
      return;
    }
    this.api.profil(id).subscribe({
      next: p => this.afficher(p),
      error: err => this.erreur.set(messageErreur(err)),
    });
  }

  enregistrer(): void {
    const id = this.auth.session()?.patientId;
    if (!id) return;
    this.message.set(null);
    this.erreur.set(null);
    // Un champ vide n'est pas envoyé : le service REST ne modifie que ce qui est renseigné
    this.api.majProfil(id, {
      email: this.email().trim() || null,
      telephone: this.telephone().trim() || null,
      adresse: this.adresse().trim() || null,
    }).subscribe({
      next: p => {
        this.afficher(p);
        this.message.set('Coordonnées mises à jour.');
      },
      error: err => this.erreur.set(messageErreur(err)),
    });
  }

  private afficher(p: PatientProfil): void {
    this.profil.set(p);
    this.email.set(p.email ?? '');
    this.telephone.set(p.telephone ?? '');
    this.adresse.set(p.adresse ?? '');
  }
}