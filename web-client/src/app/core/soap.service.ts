import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_URL } from './config';
import { DroitsCnam } from './models';

@Injectable({ providedIn: 'root' })
export class SoapService {
  private readonly http = inject(HttpClient);
  private readonly ns = 'http://enicarthage.tn/soc/dossier-patient';

  verifierDroits(patientId: string, numCnam: string, codeActe: string): Observable<DroitsCnam> {
    const enveloppe = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:dp="${this.ns}">
  <soapenv:Header/>
  <soapenv:Body>
    <dp:verifierDroitsCNAMRequest>
      <dp:patientId>${this.echapper(patientId)}</dp:patientId>
      <dp:numCnam>${this.echapper(numCnam)}</dp:numCnam>
      <dp:codeActe>${this.echapper(codeActe)}</dp:codeActe>
    </dp:verifierDroitsCNAMRequest>
  </soapenv:Body>
</soapenv:Envelope>`;

    return this.http
      .post(`${API_URL}/ws`, enveloppe, {
        headers: { 'Content-Type': 'text/xml; charset=utf-8' },
        responseType: 'text',
      })
      .pipe(
        map(texte => this.lireReponse(texte)),
        catchError((err: unknown) => {
          // Une SOAP Fault arrive avec un code HTTP 500 et un corps XML ;
          // une erreur de la Gateway (401, 403) arrive avec un corps JSON
          if (err instanceof HttpErrorResponse && typeof err.error === 'string') {
            const faute = this.lireFaute(err.error);
            if (faute) return throwError(() => new Error(faute));
            try {
              const json = JSON.parse(err.error);
              if (typeof json.erreur === 'string') return throwError(() => new Error(json.erreur));
            } catch {
              // corps non JSON : on laisse l'erreur d'origine
            }
          }
          return throwError(() => err);
        }),
      );
  }

  private lireReponse(texte: string): DroitsCnam {
    const doc = new DOMParser().parseFromString(texte, 'text/xml');
    const faute = doc.getElementsByTagName('faultstring')[0]?.textContent;
    if (faute) throw new Error(faute);

    const valeur = (nom: string) => doc.getElementsByTagNameNS(this.ns, nom)[0]?.textContent ?? '';
    return {
      droitsOuverts: valeur('droitsOuverts') === 'true',
      tauxRemboursement: Number(valeur('tauxRemboursement')),
      regime: valeur('regime'),
      motif: valeur('motif'),
    };
  }

  private lireFaute(texte: string): string | null {
    const doc = new DOMParser().parseFromString(texte, 'text/xml');
    return doc.getElementsByTagName('faultstring')[0]?.textContent ?? null;
  }

  private echapper(valeur: string): string {
    return valeur
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}