import { Injectable, inject, signal } from '@angular/core';
import { API_URL } from './config';
import { AuthService } from './auth.service';
import { FicheIntervention } from './models';
import { ToastService } from './toast.service';
import { libelle } from './utils';

@Injectable({ providedIn: 'root' })
export class AlertesService {
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);
  private source: EventSource | null = null;

  readonly connecte = signal(false);
  readonly nouvelles = signal<FicheIntervention[]>([]); // fiches reçues en direct
  readonly nonLues = signal(0);

  demarrer(): void {
    if (this.source) return;
    const jeton = this.auth.token();
    if (!jeton) return;

    // EventSource ne peut pas envoyer d'en-tête : la Gateway accepte le jeton en paramètre pour ce chemin
    const source = new EventSource(`${API_URL}/api/interventions/stream?access_token=${encodeURIComponent(jeton)}`);
    this.source = source;

    source.onopen = () => this.connecte.set(true);
    source.onerror = () => {
      this.connecte.set(false);
      // fermé définitivement (jeton refusé, par exemple) : on libère pour pouvoir reconnecter plus tard
      if (source.readyState === EventSource.CLOSED) this.source = null;
    };
    source.addEventListener('intervention', event => {
      const fiche = JSON.parse((event as MessageEvent<string>).data) as FicheIntervention;
      this.nouvelles.update(liste => [fiche, ...liste].slice(0, 50));
      this.nonLues.update(n => n + 1);

      const critique = fiche.alerte.gravite === 'GRAVITE_CRITIQUE';
      this.toasts.afficher({
        type: critique ? 'critique' : 'avertissement',
        titre: critique ? 'Alerte critique' : 'Nouvelle alerte',
        texte: `${libelle(fiche.alerte.type)} - patient ${fiche.patientId}`,
        ficheId: fiche.id,
      });
    });
  }

  arreter(): void {
    this.source?.close();
    this.source = null;
    this.connecte.set(false);
    this.nouvelles.set([]);
    this.nonLues.set(0);
  }

  marquerLues(): void {
    this.nonLues.set(0);
  }
}
