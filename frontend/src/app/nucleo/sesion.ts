import { computed, inject, Injector, Service, signal } from '@angular/core';
import { FirebaseOptions, initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Api } from './api';
import { Perfil } from './modelos';

/** Sesión del usuario: Firebase valida la clave y la API responde con el rol. */
@Service()
export class Sesion {
  private readonly injector = inject(Injector);
  private auth?: Auth;
  private readonly _perfil = signal<Perfil | null>(null);
  /** Dirección del servidor. Vacía en local, donde el proxy de Angular reenvía /api. */
  apiUrl = '';
  readonly perfil = this._perfil.asReadonly();
  readonly esAdministrador = computed(() => this._perfil()?.rol === 'administrador');

  /** Se ejecuta antes de mostrar la aplicación y recupera la sesión guardada. */
  async iniciar(): Promise<void> {
    const local = location.hostname === 'localhost';
    // Firebase Hosting publica la configuración del proyecto en esta ruta.
    const opciones: FirebaseOptions = local
      ? { apiKey: 'demo', projectId: 'demo-inventario' }
      : await (await fetch('/__/firebase/init.json')).json();
    this.apiUrl = (await (await fetch('/config.json')).json()).apiUrl.replace(/\/$/, '');
    this.auth = getAuth(initializeApp(opciones));
    if (local) connectAuthEmulator(this.auth, 'http://localhost:9099', { disableWarnings: true });
    await this.auth.authStateReady();
    if (this.auth.currentUser) {
      try { await this.cargarPerfil(); } catch { /* se pedirá iniciar sesión de nuevo */ }
    }
  }
  async entrar(correo: string, clave: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth!, correo, clave);
    try { await this.cargarPerfil(); } catch (e) { await this.salir(); throw e; }
  }
  async salir(): Promise<void> {
    await signOut(this.auth!);
    this._perfil.set(null);
  }
  async token(): Promise<string | undefined> { return this.auth?.currentUser?.getIdToken(); }

  private async cargarPerfil() { this._perfil.set(await this.injector.get(Api).perfil()); }
}
