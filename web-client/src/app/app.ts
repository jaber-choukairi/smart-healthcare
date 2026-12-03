import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlertesService } from './core/alertes.service';
import { AuthService } from './core/auth.service';
import { Role } from './core/models';
import { initiales } from './core/utils';
import { Icone } from './ui/icone';
import { LibellePipe } from './ui/libelle.pipe';
import { Toasts } from './ui/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icone, Toasts, LibellePipe],
  template: `
    <div class="app" [class.connecte]="auth.estConnecte()">
      @if (auth.session(); as s) {
        @if (menuOuvert()) {
          <div class="voile" (click)="menuOuvert.set(false)"></div>
        }

        <aside class="sidebar" [class.ouvert]="menuOuvert()">
          <a class="marque" routerLink="/" (click)="menuOuvert.set(false)">
            <span class="marque-logo"><app-icone nom="coeur" /></span>
            <span>
              <strong>Smart Healthcare</strong>
              <small>Hôpital connecté</small>
            </span>
          </a>

          <nav class="nav" (click)="menuOuvert.set(false)">
            @if (s.role === 'PATIENT') {
              <p class="nav-titre">Mon espace</p>
              <a class="nav-lien" routerLink="/patient/rendez-vous" routerLinkActive="actif">
                <app-icone nom="calendrier" /> Rendez-vous
              </a>
              <a class="nav-lien" routerLink="/patient/ordonnances" routerLinkActive="actif">
                <app-icone nom="ordonnance" /> Ordonnances
              </a>
              <a class="nav-lien" routerLink="/patient/profil" routerLinkActive="actif">
                <app-icone nom="utilisateur" /> Mon profil
              </a>
            }

            @if (s.role === 'MEDECIN' || s.role === 'ADMIN') {
              <p class="nav-titre">Suivi médical</p>
              <a class="nav-lien" routerLink="/medecin/dashboard" routerLinkActive="actif">
                <app-icone nom="tableau" /> Tableau de bord
              </a>
              <a class="nav-lien" routerLink="/medecin/alertes" routerLinkActive="actif">
                <app-icone nom="cloche" /> Alertes
                @if (alertes.nonLues() > 0) {
                  <span class="nav-badge">{{ alertes.nonLues() }}</span>
                }
              </a>
            }

            @if (s.role === 'ADMIN') {
              <p class="nav-titre">Administration</p>
              <a class="nav-lien" routerLink="/admin/console" routerLinkActive="actif">
                <app-icone nom="console" /> Console
              </a>
            }
          </nav>

          <div class="utilisateur-carte">
            <span class="avatar">{{ initiales(s.username) }}</span>
            <div class="utilisateur-infos">
              <strong>{{ s.username }}</strong>
              <small>{{ s.role | libelle }}</small>
            </div>
            <button type="button" class="btn-icone" (click)="deconnexion()" title="Se déconnecter" aria-label="Se déconnecter">
              <app-icone nom="sortie" />
            </button>
          </div>
        </aside>
      }

      <div class="zone">
        @if (auth.session(); as s) {
          <header class="topbar">
            <div class="topbar-gauche">
              <button type="button" class="btn-icone bouton-menu" (click)="menuOuvert.set(true)" aria-label="Ouvrir le menu">
                <app-icone nom="menu" />
              </button>
              <span class="topbar-section">{{ section(s.role) }}</span>
            </div>
            <div class="topbar-droite">
              @if (s.role !== 'PATIENT') {
                <span class="pastille" [class.pastille-ok]="alertes.connecte()">
                  <span class="point"></span>
                  Flux d'alertes {{ alertes.connecte() ? 'actif' : 'hors ligne' }}
                </span>
              }
              <span class="date-jour">{{ aujourdhui }}</span>
            </div>
          </header>
        }

        <main class="page">
          <router-outlet />
        </main>
      </div>
    </div>

    <app-toasts />
  `,
})
export class App {
  readonly auth = inject(AuthService);
  readonly alertes = inject(AlertesService);
  private readonly router = inject(Router);

  readonly menuOuvert = signal(false);
  readonly initiales = initiales;
  readonly aujourdhui = (() => {
    const texte = new Date().toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    return texte.charAt(0).toUpperCase() + texte.slice(1);
  })();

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

  section(role: Role): string {
    switch (role) {
      case 'PATIENT': return 'Espace patient';
      case 'MEDECIN': return 'Espace médecin';
      case 'ADMIN': return 'Administration';
    }
  }

  deconnexion(): void {
    this.menuOuvert.set(false);
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
