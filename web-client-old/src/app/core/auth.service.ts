import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { API_URL } from './config';
import { LoginResponse, Role, Session } from './models';

const CLE_SESSION = 'smart-healthcare-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly session = signal<Session | null>(this.charger());
  readonly estConnecte = computed(() => this.session() !== null);
  readonly role = computed<Role | null>(() => this.session()?.role ?? null);

  login(username: string, password: string): Observable<Session> {
    return this.http.post<LoginResponse>(`${API_URL}/auth/login`, { username, password }).pipe(
      map((r): Session => ({
        token: r.token,
        username: r.username,
        role: r.role,
        patientId: r.patientId,
        expireA: Date.now() + r.expireDansSecondes * 1000,
      })),
      tap(session => {
        this.session.set(session);
        sessionStorage.setItem(CLE_SESSION, JSON.stringify(session));
      }),
    );
  }

  logout(): void {
    this.session.set(null);
    sessionStorage.removeItem(CLE_SESSION);
  }

  token(): string | null {
    const s = this.session();
    return s && s.expireA > Date.now() ? s.token : null;
  }

  // Page d'accueil de chaque rôle
  pageAccueil(role: Role | null): string {
    switch (role) {
      case 'PATIENT': return '/patient/rendez-vous';
      case 'MEDECIN':
      case 'ADMIN': return '/medecin/dashboard';
      default: return '/login';
    }
  }

  private charger(): Session | null {
    try {
      const brut = sessionStorage.getItem(CLE_SESSION);
      if (!brut) return null;
      const s = JSON.parse(brut) as Session;
      return s.expireA > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}