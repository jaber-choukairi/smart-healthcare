import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthService } from './core/auth.service';
import { roleGuard } from './core/guards';
import { AdminConsolePage } from './pages/admin-console';
import { LoginPage } from './pages/login';
import { MedecinAlertesPage } from './pages/medecin-alertes';
import { MedecinDashboardPage } from './pages/medecin-dashboard';
import { MedecinPatientPage } from './pages/medecin-patient';
import { PatientOrdonnancesPage } from './pages/patient-ordonnances';
import { PatientProfilPage } from './pages/patient-profil';
import { PatientRendezVousPage } from './pages/patient-rendez-vous';

export const routes: Routes = [
  { path: 'login', component: LoginPage, title: 'Connexion - Smart Healthcare' },

  // Espace patient
  { path: 'patient/rendez-vous', component: PatientRendezVousPage, title: 'Rendez-vous - Smart Healthcare', canActivate: [roleGuard(['PATIENT'])] },
  { path: 'patient/ordonnances', component: PatientOrdonnancesPage, title: 'Ordonnances - Smart Healthcare', canActivate: [roleGuard(['PATIENT'])] },
  { path: 'patient/profil', component: PatientProfilPage, title: 'Mon profil - Smart Healthcare', canActivate: [roleGuard(['PATIENT'])] },

  // Espace médecin (et administrateur)
  { path: 'medecin/dashboard', component: MedecinDashboardPage, title: 'Tableau de bord - Smart Healthcare', canActivate: [roleGuard(['MEDECIN', 'ADMIN'])] },
  { path: 'medecin/patients/:id', component: MedecinPatientPage, title: 'Dossier patient - Smart Healthcare', canActivate: [roleGuard(['MEDECIN', 'ADMIN'])] },
  { path: 'medecin/alertes', component: MedecinAlertesPage, title: 'Alertes - Smart Healthcare', canActivate: [roleGuard(['MEDECIN', 'ADMIN'])] },

  // Espace administrateur
  { path: 'admin/console', component: AdminConsolePage, title: 'Console - Smart Healthcare', canActivate: [roleGuard(['ADMIN'])] },

  // Accueil : redirige vers la page du rôle, ou vers la connexion
  {
    path: '',
    pathMatch: 'full',
    redirectTo: () => {
      const auth = inject(AuthService);
      return auth.estConnecte() ? auth.pageAccueil(auth.role()) : '/login';
    },
  },
  { path: '**', redirectTo: '' },
];
