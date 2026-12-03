import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { messageErreur } from '../core/utils';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <section class="login">
      <div class="carte">
        <h1>Connexion</h1>
        <p class="aide">Plateforme Smart Healthcare : hôpital connecté et suivi de santé à domicile.</p>

        <form (ngSubmit)="connecter()">
          <label>Utilisateur
            <input name="username" [(ngModel)]="username" autocomplete="username" required>
          </label>
          <label>Mot de passe
            <input name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required>
          </label>
          @if (erreur()) {
            <p class="erreur">{{ erreur() }}</p>
          }
          <button type="submit" [disabled]="enCours()">Se connecter</button>
        </form>

        <div class="demo">
          <p class="aide">Comptes de démonstration (à supprimer en production) :</p>
          <div class="boutons">
            <button type="button" class="secondaire petit" (click)="remplir('amine', 'patient123')">Patient</button>
            <button type="button" class="secondaire petit" (click)="remplir('dr.mansour', 'medecin123')">Médecin</button>
            <button type="button" class="secondaire petit" (click)="remplir('admin', 'admin123')">Administrateur</button>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly username = signal('');
  readonly password = signal('');
  readonly erreur = signal<string | null>(null);
  readonly enCours = signal(false);

  remplir(utilisateur: string, motDePasse: string): void {
    this.username.set(utilisateur);
    this.password.set(motDePasse);
  }

  connecter(): void {
    this.erreur.set(null);
    this.enCours.set(true);
    this.auth.login(this.username(), this.password()).subscribe({
      next: session => {
        this.enCours.set(false);
        this.router.navigateByUrl(this.auth.pageAccueil(session.role));
      },
      error: err => {
        this.enCours.set(false);
        this.erreur.set(messageErreur(err));
      },
    });
  }
}