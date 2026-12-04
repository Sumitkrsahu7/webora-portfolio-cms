import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { parseAdminErrorPayload } from './contract-utils';

export const ADMIN_TOKEN_KEY = 'velanture_admin_token';

@Injectable({ providedIn: 'root' })
export class AdminSessionService {
  private readonly unauthorizedSubject = new Subject<string>();
  readonly unauthorized$ = this.unauthorizedSubject.asObservable();

  getToken(): string {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  }

  setToken(token: string): void {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  }

  clearToken(): void {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }

  notifyUnauthorized(message = 'Your session expired or access was denied. Please sign in again.'): void {
    this.unauthorizedSubject.next(message);
  }

  extractFieldErrors(err: unknown): Record<string, string> {
    return parseAdminErrorPayload(err, '').fieldErrors;
  }

  extractErrorMessage(err: unknown, fallback: string): string {
    return parseAdminErrorPayload(err, fallback).message;
  }
}
