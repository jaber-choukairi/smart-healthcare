import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';
import { Creneau, FicheIntervention, Medecin, Ordonnance, PatientProfil, RendezVous } from './models';

export interface CorpsRendezVous { patientId: string; medecinId: string; date: string; heure: string; motif: string; }
export interface CorpsModification { medecinId: string; date: string; heure: string; motif: string; }
export interface CorpsProfil { email: string | null; telephone: string | null; adresse: string | null; }
export interface CorpsAlerte { patientId: string; type: string; gravite: string; message: string; valeurMesuree: number; }

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // ----- Agenda et rendez-vous -----
  medecins() {
    return this.http.get<Medecin[]>(`${API_URL}/api/medecins`);
  }
  creneaux(medecinId: string, date: string) {
    return this.http.get<Creneau[]>(`${API_URL}/api/creneaux`, { params: { medecinId, date } });
  }
  rendezVous(patientId: string) {
    return this.http.get<RendezVous[]>(`${API_URL}/api/rendez-vous`, { params: { patientId } });
  }
  creerRendezVous(corps: CorpsRendezVous) {
    return this.http.post<RendezVous>(`${API_URL}/api/rendez-vous`, corps);
  }
  modifierRendezVous(id: string, corps: CorpsModification) {
    return this.http.put<RendezVous>(`${API_URL}/api/rendez-vous/${id}`, corps);
  }
  annulerRendezVous(id: string) {
    return this.http.delete<void>(`${API_URL}/api/rendez-vous/${id}`);
  }

  // ----- Patient -----
  profil(id: string) {
    return this.http.get<PatientProfil>(`${API_URL}/api/patients/${id}`);
  }
  majProfil(id: string, corps: CorpsProfil) {
    return this.http.patch<PatientProfil>(`${API_URL}/api/patients/${id}`, corps);
  }
  ordonnances(id: string) {
    return this.http.get<Ordonnance[]>(`${API_URL}/api/patients/${id}/ordonnances`);
  }

  // ----- Orchestrateur -----
  interventions() {
    return this.http.get<FicheIntervention[]>(`${API_URL}/api/interventions`);
  }
  simulerAlerte(corps: CorpsAlerte) {
    return this.http.post<FicheIntervention>(`${API_URL}/api/workflow/alertes`, corps);
  }
}
