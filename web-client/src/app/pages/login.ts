import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { messageErreur } from '../core/utils';
import { Icone } from '../ui/icone';
import { Message } from '../ui/message';

@Component({
  selector: 'app-login',
  imports: [FormsModule, Icone, Message],
  template: `
    <div class="login-page">
      <section class="login-marque">
        <div class="login-marque-contenu">
          <span class="marque-logo grand"><app-icone nom="coeur" /></span>
          <h1>Smart Healthcare</h1>
          <p>La plateforme d'hôpital connecté et de suivi de santé à domicile.</p>
          <ul class="login-points">
            <li><app-icone nom="calendrier" /> Prise de rendez-vous en ligne</li>
            <li><app-icone nom="pouls" /> Alertes médicales en temps réel</li>
            <li><app-icone nom="tableau" /> Dossiers patients consolidés</li>
            <li><app-icone nom="bouclier" /> Accès sécurisé selon votre rôle</li>
          </ul>
        </div>
      </section>

      <section class="login-formulaire">
        <div class="login-boite">
          <h2>Connexion</h2>
          <p class="aide">Identifiez-vous pour accéder à votre espace.</p>

          <form (ngSubmit)="connecter()">
            <div class="champ">
              <label class="champ-etiquette" for="username">Utilisateur</label>
              <input id="username" name="username" [(ngModel)]="username" autocomplete="username" required>
            </div>
            <div class="champ">
              <label class="champ-etiquette" for="password">Mot de passe</label>
              <input id="password" name="password" type="password" [(ngModel)]="password" autocomplete="current-password" required>
            </div>

            @if (erreur()) {
              <app-message type="erreur">{{ erreur() }}</app-message>
            }

            <button type="submit" class="btn btn-primaire btn-bloc" [disabled]="enCours()">
              {{ enCours() ? 'Connexion en cours…' : 'Se connecter' }}
            </button>
          </form>

          <div class="demo">
            <p class="demo-titre">Comptes de démonstration</p>
            <div class="demo-liste">
              @for (c of comptes; track c.username) {
                <button type="button" class="demo-compte" (click)="remplir(c.username, c.motDePasse)">
                  <span class="avatar petit"><app-icone [nom]="c.icone" /></span>
                  <span><strong>{{ c.role }}</strong><small>{{ c.username }}</small></span>
                </button>
              }
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly username = signal('');
  readonly password = signal('');
  readonly erreur = signal<string | null>(null);
  readonly enCours = signal(false);

  readonly comptes = [
    { role: 'Patient', username: 'amine', motDePasse: 'patient123', icone: 'utilisateur' },
    { role: 'Médecin', username: 'dr.mansour', motDePasse: 'medecin123', icone: 'pouls' },
    { role: 'Administrateur', username: 'admin', motDePasse: 'admin123', icone: 'bouclier' },
  ];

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
