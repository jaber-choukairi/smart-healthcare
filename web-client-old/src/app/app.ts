import { Component, effect, inject, untracked } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlertesService } from './core/alertes.service';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/">Smart Healthcare</a>

      @if (auth.session(); as s) {
        <nav>
          @if (s.role === 'PATIENT') {
            <a routerLink="/patient/rendez-vous" routerLinkActive="actif">Rendez-vous</a>
            <a routerLink="/patient/ordonnances" routerLinkActive="actif">Ordonnances</a>
            <a routerLink="/patient/profil" routerLinkActive="actif">Mon profil</a>
          }
          @if (s.role === 'MEDECIN' || s.role === 'ADMIN') {
            <a routerLink="/medecin/dashboard" routerLinkActive="actif">Tableau de bord</a>
            <a routerLink="/medecin/alertes" routerLinkActive="actif">
              Alertes
              @if (alertes.nonLues() > 0) {
                <span class="badge-alerte">{{ alertes.nonLues() }}</span>
              }
            </a>
          }
          @if (s.role === 'ADMIN') {
            <a routerLink="/admin/console" routerLinkActive="actif">Console</a>
          }
        </nav>
        <div class="utilisateur">
          <span>{{ s.username }} ({{ s.role }})</span>
          <button type="button" class="secondaire petit" (click)="deconnexion()">Déconnexion</button>
        </div>
      }
    </header>

    <main>
      <router-outlet />
    </main>
  `,
})
export class App {
  readonly auth = inject(AuthService);
  readonly alertes = inject(AlertesService);
  private readonly router = inject(Router);

  constructor() {
    // Flux d'alertes en direct : actif seulement pour le personnel (médecin, administrateur)
    effect(() => {
      const session = this.auth.session();
      untracked(() => {
        if (session && (session.role === 'MEDECIN' || session.role === 'ADMIN')) {
          this.alertes.demarrer();
        } else {
          this.alertes.arreter();
        }
      });
    });
  }

  deconnexion(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}