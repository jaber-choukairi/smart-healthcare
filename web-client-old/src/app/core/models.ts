export type Role = 'PATIENT' | 'MEDECIN' | 'ADMIN';

export interface LoginResponse {
  token: string;
  type: string;
  expireDansSecondes: number;
  username: string;
  role: Role;
  patientId: string | null;
}

export interface Session {
  token: string;
  username: string;
  role: Role;
  patientId: string | null;
  expireA: number; // date d'expiration en millisecondes
}

// ---------- Service REST ----------
export interface Medecin { id: string; nom: string; specialite: string; }
export interface Creneau { medecinId: string; date: string; heure: string; }
export interface RendezVous {
  id: string;
  patientId: string;
  medecinId: string;
  date: string;
  heure: string;
  motif: string | null;
  statut: 'CONFIRME' | 'ANNULE';
  type: 'CONSULTATION' | 'URGENCE';
}
export interface PatientProfil {
  id: string;
  nom: string;
  prenom: string;
  dateNaissance: string;
  email: string;
  telephone: string;
  adresse: string;
}
export interface MedicamentOrdonnance { nom: string; posologie: string; duree: string; }
export interface Ordonnance {
  id: string;
  patientId: string;
  date: string;
  medecinId: string;
  medicaments: MedicamentOrdonnance[];
}

// ---------- Orchestrateur ----------
export interface EtapeWorkflow {
  numero: number;
  nom: string;
  protocole: string;
  statut: string;
  dureeMs: number;
  detail: string | null;
}
export interface AlerteInfo { id: string; type: string; gravite: string; message: string; valeurMesuree: number; }
export interface Couverture { droitsOuverts: boolean; tauxRemboursement: number; regime: string; motif: string; }
export interface Urgence {
  rendezVousId: string;
  medecinId: string;
  date: string;
  heure: string;
  ambulanceDeclenchee: boolean;
  referenceAmbulance: string | null;
}
export interface FicheIntervention {
  id: string;
  creeLe: string;
  patientId: string;
  statut: string;
  alerte: AlerteInfo;
  couverture: Couverture | null;
  urgence: Urgence | null;
  etapes: EtapeWorkflow[];
  patient?: PatientClinique | null;
}

// ---------- GraphQL ----------
export type NiveauRisque = 'FAIBLE' | 'MODERE' | 'ELEVE' | 'CRITIQUE';

export interface ConstanteVitale {
  horodatage?: string;
  frequenceCardiaque: number;
  spo2: number;
  temperature: number;
  tensionSystolique: number;
  tensionDiastolique: number;
}
export interface Traitement { nom: string; posologie: string; depuis?: string; }
export interface Contact { email: string | null; telephone: string | null; adresse: string | null; }
export interface ActeSoin {
  feuilleId: string;
  dateEmission: string;
  codeActe: string;
  libelle: string;
  montantTotal: number;
  tauxRemboursement: number;
  montantRembourse: number;
}
export interface FicheResume {
  id: string;
  creeLe: string;
  statut: string;
  alerte: { type: string; gravite: string; message: string };
  urgence: { rendezVousId: string; ambulanceDeclenchee: boolean; referenceAmbulance: string | null } | null;
}
export interface PatientClinique {
  id: string;
  nom: string;
  prenom: string;
  age: number;
  service: string;
  pathologie: string;
  niveauRisque: NiveauRisque;
  derniereConstante?: ConstanteVitale | null;
  constantesVitales?: ConstanteVitale[];
  traitementEnCours?: Traitement[];
  contact?: Contact | null;
  historiqueSoins?: ActeSoin[] | null;
  alertes?: FicheResume[] | null;
}
export interface Statistiques {
  totalPatients: number;
  parService: { service: string; nombre: number }[];
  parRisque: { niveauRisque: NiveauRisque; nombre: number }[];
}

// ---------- SOAP ----------
export interface DroitsCnam {
  droitsOuverts: boolean;
  tauxRemboursement: number;
  regime: string;
  motif: string;
}