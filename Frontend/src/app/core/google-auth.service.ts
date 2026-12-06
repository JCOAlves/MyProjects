// src/app/core/google-auth.service.ts
import { Injectable } from '@angular/core';
import  environment  from '../../environments/environment';

declare const google: any;

@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  readonly enabled = !!environment.googleClientId;
  private scriptPromise?: Promise<void>;

  private load(): Promise<void> {
    this.scriptPromise ??= new Promise<void>((resolve, reject) => {
      if ((window as any).google?.accounts?.id) return resolve();
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        this.scriptPromise = undefined; // permite tentar de novo
        reject(new Error('Não foi possível carregar o login do Google.'));
      };
      document.head.appendChild(script);
    });
    return this.scriptPromise;
  }

  async renderButton(host: HTMLElement, onCredential: (idToken: string) => void): Promise<void> {
    await this.load();
    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response: { credential: string }) => onCredential(response.credential),
      use_fedcm_for_prompt: true,
    });
    google.accounts.id.renderButton(host, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      locale: 'pt-BR',
      width: Math.min(400, host.clientWidth || 320),
    });
  }
}