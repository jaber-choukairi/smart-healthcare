import { HttpErrorResponse } from '@angular/common/http';
import { ConstanteVitale } from './models';

// Extrait un message lisible d'une erreur HTTP (ProblemDetail, erreur de la Gateway, panne réseau...)
export function messageErreur(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Impossible de joindre la Gateway (service arrêté ou problème réseau)';
    }
    const corps = err.error;
    if (corps && typeof corps === 'object') {
      if (typeof corps.detail === 'string') return corps.detail;
      if (typeof corps.erreur === 'string') return corps.erreur;
      if (typeof corps.message === 'string') return corps.message;
    }
    if (err.status === 503) return 'Service indisponible (503)';
    return `Erreur ${err.status}`;
  }
  if (err instanceof Error) return err.message;
  return 'Erreur inconnue';
}

// Date du jour au format yyyy-MM-dd, en heure locale
export function dateLocale(d: Date): string {
  const mois = String(d.getMonth() + 1).padStart(2, '0');
  const jour = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mois}-${jour}`;
}

// Mêmes seuils critiques que le service gRPC de télémétrie
export function anormale(c: ConstanteVitale, champ: 'fc' | 'spo2' | 'temp' | 'tension'): boolean {
  switch (champ) {
    case 'fc': return c.frequenceCardiaque > 140 || c.frequenceCardiaque < 40;
    case 'spo2': return c.spo2 < 90;
    case 'temp': return c.temperature > 39.5;
    case 'tension': return c.tensionSystolique > 180;
  }
}