import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule }         from '@angular/common';
import { FormsModule }          from '@angular/forms';
import { MatButtonModule }      from '@angular/material/button';
import { MatFormFieldModule }   from '@angular/material/form-field';
import { MatInputModule }       from '@angular/material/input';
import { MatIconModule }        from '@angular/material/icon';
import { Subscription }         from 'rxjs';

import { DeliveryTrackingComponent }  from './delivery-tracking.component';
import { DeliveryMapComponent }       from './delivery-map.component';
import { LivreurGpsService }          from './livreur-gps.service';
import { AuthService }                from '../../../auth/services/auth.service';

/**
 * Page de démonstration du tracking GPS.
 *
 * En production :
 *  - Le livreur ouvre "livreur-gps.service.start(livreurId)" depuis son interface dédiée
 *  - Le client ouvre <app-delivery-tracking [deliveryId]="id"> depuis sa page de réservation
 *
 * Ici les deux sont dans le même composant pour tester sans mobile.
 *
 * Route : /delivery/demo
 */
@Component({
  selector: 'app-delivery-demo',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatFormFieldModule, MatInputModule, MatIconModule,
    DeliveryTrackingComponent, DeliveryMapComponent,
  ],
  template: `
    <div class="demo-page">

      <h2>Demo Tracking GPS en temps réel</h2>
      <p class="subtitle">
        Simule le livreur et affiche le tracking côté client dans le même navigateur.
      </p>

      <!-- ── Formulaire de configuration ─────────────────────── -->
      <div class="config-panel" *ngIf="!started">

        <mat-form-field appearance="outline">
          <mat-label>ID Livreur (User RECYCLE_PARTNER)</mat-label>
          <input matInput type="number" [(ngModel)]="livreurId" min="1">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>ID Delivery (après assignerAutomatiquement)</mat-label>
          <input matInput type="number" [(ngModel)]="deliveryId" min="1">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Latitude client (point d'arrivée)</mat-label>
          <input matInput type="number" step="0.0001" [(ngModel)]="clientLat">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Longitude client (point d'arrivée)</mat-label>
          <input matInput type="number" step="0.0001" [(ngModel)]="clientLng">
        </mat-form-field>

        <button mat-raised-button color="primary"
                [disabled]="!livreurId || !deliveryId"
                (click)="startDemo()">
          <mat-icon>play_arrow</mat-icon>
          Démarrer la simulation
        </button>

        <p class="hint">
          Prérequis : créer une Delivery via
          <code>POST /deliveries/{{ '{' }}reservationId{{ '}' }}/assign</code>
          et noter l'ID retourné.
        </p>
      </div>

      <!-- ── Vue en direct ────────────────────────────────────── -->
      <div class="live-view" *ngIf="started">

        <!-- Panneau livreur (gauche) -->
        <div class="panel panel--livreur">
          <h4>
            <mat-icon>directions_bike</mat-icon>
            Livreur #{{ livreurId }}
          </h4>
          <p class="panel-sub">Position envoyée toutes les 5s via STOMP</p>

          <div *ngIf="livreurPos" class="coords-mini">
            <span>{{ livreurPos.latitude  | number:'1.5-5' }}°N</span>
            <span>{{ livreurPos.longitude | number:'1.5-5' }}°E</span>
          </div>
          <div *ngIf="!livreurPos" class="mini-wait">Envoi en cours...</div>

          <div class="view-toggle">
            <button mat-stroked-button
                    [color]="showMap ? 'primary' : ''"
                    (click)="showMap = true">
              <mat-icon>map</mat-icon> Carte
            </button>
            <button mat-stroked-button
                    [color]="!showMap ? 'primary' : ''"
                    (click)="showMap = false">
              <mat-icon>list</mat-icon> Données
            </button>
          </div>

          <button mat-stroked-button color="warn" (click)="stopDemo()">
            <mat-icon>stop</mat-icon> Arrêter
          </button>
        </div>

        <!-- Panneau client (droite) -->
        <div class="panel panel--client panel--full">
          <h4>
            <mat-icon>person</mat-icon>
            Client — vue temps réel
          </h4>
          <p class="panel-sub">Abonné à /topic/tracking/{{ deliveryId }}</p>

          <!-- Vue CARTE (Google Maps) -->
          <app-delivery-map
            *ngIf="showMap"
            [deliveryId]="deliveryId!"
            [clientLat]="clientLat"
            [clientLng]="clientLng"
            clientName="Client">
          </app-delivery-map>

          <!-- Vue DONNÉES (texte) — fallback sans clé API -->
          <app-delivery-tracking
            *ngIf="!showMap"
            [deliveryId]="deliveryId!"
            [simulateLivreur]="false">
          </app-delivery-tracking>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .demo-page {
      padding: 2rem;
      max-width: 900px;
      margin: 0 auto;
    }
    h2 { font-size: 1.5rem; margin-bottom: .25rem; }
    .subtitle { color: #6c7086; margin-bottom: 2rem; }

    .config-panel {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      max-width: 400px;
    }
    .hint {
      font-size: .8rem;
      color: #6c7086;
    }
    code {
      background: #313244;
      padding: .1rem .35rem;
      border-radius: 4px;
      font-size: .78rem;
    }

    .panel {
      background: #1e1e2e;
      border: 1px solid #313244;
      border-radius: 12px;
      padding: 1.25rem;
    }
    .panel h4 {
      display: flex;
      align-items: center;
      gap: .4rem;
      margin: 0 0 .25rem;
      font-size: 1rem;
    }
    .panel-sub { font-size: .78rem; color: #6c7086; margin: 0 0 1rem; }

    .panel--livreur { border-color: #f38ba8; max-width: 280px; }
    .panel--client  { border-color: #a6e3a1; }
    .panel--full    { flex: 1; }

    .live-view {
      display: flex;
      gap: 1.5rem;
      align-items: flex-start;
    }

    .coords-mini {
      display: flex;
      gap: 1rem;
      font-variant-numeric: tabular-nums;
      font-size: .95rem;
      font-weight: 600;
      margin-bottom: 1rem;
      color: #f38ba8;
    }
    .mini-wait { color: #6c7086; font-size: .85rem; margin-bottom: 1rem; }

    .view-toggle {
      display: flex;
      gap: .5rem;
      margin-bottom: 1rem;
    }

    @media (max-width: 768px) {
      .live-view { flex-direction: column; }
      .panel--livreur { max-width: 100%; width: 100%; }
    }
  `],
})
export class DeliveryDemoComponent implements OnInit, OnDestroy {

  livreurId:  number | null = null;
  deliveryId: number | null = null;
  started     = false;
  livreurPos: { latitude: number; longitude: number } | null = null;

  // Coordonnées GPS du client — pré-remplies sur Tunis centre pour la démo
  // TODO: en production, récupérer depuis la réservation (User.latitude/longitude)
  clientLat = 36.8190;
  clientLng = 10.1658;

  showMap = true; // basculer entre vue carte et vue texte

  private sub: Subscription | null = null;

  constructor(
    private livreurGps: LivreurGpsService,
    private auth:       AuthService,
  ) {}

  ngOnInit(): void {
    // Pré-remplir avec les données du user connecté si livreur
    const user = this.auth.getCurrentUser();
    if (user) this.livreurId = user.userId;
  }

  startDemo(): void {
    if (!this.livreurId || !this.deliveryId) return;

    this.started = true;
    this.livreurGps.start(this.livreurId);

    this.sub = this.livreurGps.getPosition().subscribe(pos => {
      this.livreurPos = pos;
    });
  }

  stopDemo(): void {
    this.livreurGps.stop();
    this.sub?.unsubscribe();
    this.sub      = null;
    this.started  = false;
    this.livreurPos = null;
  }

  ngOnDestroy(): void {
    this.stopDemo();
  }
}
