import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from './config';

export interface ReponseGraphql<T> {
  data: T | null;
  errors: string[]; // erreurs partielles : certains champs peuvent être indisponibles
}

@Injectable({ providedIn: 'root' })
export class GraphqlService {
  private readonly http = inject(HttpClient);

  executer<T>(query: string, variables: Record<string, unknown> = {}): Observable<ReponseGraphql<T>> {
    return this.http
      .post<{ data: T | null; errors?: { message: string }[] }>(`${API_URL}/graphql`, { query, variables })
      .pipe(map(r => ({ data: r.data, errors: (r.errors ?? []).map(e => e.message) })));
  }
}

// ---------- Les requêtes du tableau de bord ----------

export const Q_DASHBOARD = `query Dashboard($filtre: PatientFilter) {
  statistiques {
    totalPatients
    parService { service nombre }
    parRisque { niveauRisque nombre }
  }
  patients(filtre: $filtre, limit: 50) {
    id nom prenom age service pathologie niveauRisque
    derniereConstante { frequenceCardiaque spo2 temperature tensionSystolique tensionDiastolique }
  }
}`;

// Une seule requête : données locales + REST (contact) + SOAP (historique) + orchestrateur (alertes)
export const Q_PATIENT = `query Patient($id: ID!) {
  patient(id: $id) {
    id nom prenom age service pathologie niveauRisque
    constantesVitales(limit: 5) { horodatage frequenceCardiaque spo2 temperature tensionSystolique tensionDiastolique }
    traitementEnCours { nom posologie depuis }
    contact { email telephone adresse }
    historiqueSoins(limit: 5) { feuilleId dateEmission codeActe libelle montantTotal tauxRemboursement montantRembourse }
    alertes(limit: 5) {
      id creeLe statut
      alerte { type gravite message }
      urgence { rendezVousId ambulanceDeclenchee referenceAmbulance }
    }
  }
}`;

// La fiche d'intervention enrichie du dossier clinique du patient
export const Q_FICHE = `query Fiche($id: ID!) {
  ficheIntervention(id: $id) {
    id creeLe statut patientId
    alerte { id type gravite message valeurMesuree }
    couverture { droitsOuverts tauxRemboursement regime motif }
    urgence { rendezVousId medecinId date heure ambulanceDeclenchee referenceAmbulance }
    etapes { numero nom protocole statut dureeMs detail }
    patient {
      id nom prenom age service pathologie niveauRisque
      derniereConstante { frequenceCardiaque spo2 temperature tensionSystolique tensionDiastolique }
      traitementEnCours { nom posologie }
    }
  }
}`;