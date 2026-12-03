import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { PatientProfil } from '../core/models';
import { initiales, messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { Message } from '../ui/message';
import { PageHeader } from '../ui/page-header';

@Component({
  selector: 'app-patient-profil',
  imports: [FormsModule, Icone, Message, PageHeader],
  template: `
    <app-page-header titre="Mon profil" sousTitre="Consultez votre identité et tenez vos coordonnées à jour." />

    @if (message()) { <app-message type="succes">{{ message() }}</app-message> }
    @if (erreur()) { <app-message type="erreur">{{ erreur() }}</app-message> }

    @if (profil(); as p) {
      <section class="patient-hero">
        <span class="avatar grand">{{ initiales(p.prenom + ' ' + p.nom) }}</span>
        <div>
          <h1>{{ p.prenom }} {{ p.nom }}</h1>
          <p class="aide">Dossier patient {{ p.id }}</p>
        </div>
      </section>

      <div class="grille-2">
        <section class="carte">
          <div class="carte-entete">
            <h2 class="carte-titre"><app-icone nom="utilisateur" /> Identité</h2>
          </div>
          <dl class="infos">
            <div><dt>Nom</dt><dd>{{ p.nom }}</dd></div>
            <div><dt>Prénom</dt><dd>{{ p.prenom }}</dd></div>
            <div><dt>Date de naissance</dt><dd>{{ p.dateNaissance }}</dd></div>
            <div><dt>Identifiant</dt><dd>{{ p.id }}</dd></div>
          </dl>
        </section>

        <section class="carte">
          <div class="carte-entete">
            <h2 class="carte-titre"><app-icone nom="modifier" /> Mes coordonnées</h2>
          </div>
          <form (ngSubmit)="enregistrer()">
            <div class="champ">
              <label class="champ-etiquette" for="email">Email</label>
              <input id="email" type="email" name="email" [(ngModel)]="email">
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="telephone">Téléphone</label>
              <input id="telephone" name="telephone" [(ngModel)]="telephone" placeholder="+216 20 123 456">
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="adresse">Adresse</label>
              <input id="adresse" name="adresse" [(ngModel)]="adresse">
            </div>
            <button type="submit" class="btn btn-primaire">Enregistrer les modifications</button>
          </form>
        </section>
      </div>
    }
  `,
})
export class PatientProfilPage implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly initiales = initiales;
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
