import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  type: 'critique' | 'avertissement' | 'succes' | 'info';
  titre: string;
  texte?: string;
  ficheId?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private compteur = 0;

  afficher(toast: Omit<Toast, 'id'>, dureeMs = 9000): void {
    const id = ++this.compteur;
    this.toasts.update(liste => [...liste, { ...toast, id }].slice(-4));
    setTimeout(() => this.fermer(id), dureeMs);
  }

  fermer(id: number): void {
    this.toasts.update(liste => liste.filter(t => t.id !== id));
  }
}
