import {
  Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule }                        from '@angular/common';
import { ActivatedRoute, Router }              from '@angular/router';
import { MatButtonModule }                     from '@angular/material/button';
import { MatIconModule }                       from '@angular/material/icon';
import { MatProgressSpinnerModule }            from '@angular/material/progress-spinner';

import { DeliveryMapComponent }                from './delivery-map.component';
import { DeliveryService, DeliveryResponseDTO } from './delivery.service';

@Component({
  selector: 'app-delivery-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    DeliveryMapComponent,
  ],
  template: `
    <main class="delivery-page">

      <!-- ── Header ──────────────────────────────────────────────────────── -->
      <div class="delivery-page__header">
        <button mat-stroked-button type="button" (click)="backToReservations()">
          <mat-icon>arrow_back</mat-icon>
          Mes réservations
        </button>

        <div>
          <p class="delivery-page__eyebrow">Suivi en direct</p>
          <h1>Livraison #{{ deliveryId }}</h1>
        </div>
      </div>

      <!-- ── Loading ─────────────────────────────────────────────────────── -->
      <div *ngIf="loading" class="delivery-page__loading">
        <mat-spinner diameter="44"></mat-spinner>
        <p>Chargement de la livraison…</p>
      </div>

      <!-- ── Erreur ───────────────────────────────────────────────────────── -->
      <div *ngIf="error" class="delivery-page__error">
        <mat-icon>error_outline</mat-icon>
        <p>{{ error }}</p>
        <button mat-stroked-button (click)="backToReservations()">Retour</button>
      </div>

      <!-- ── Carte live ────────────────────────────────────────────────────── -->
      <ng-container *ngIf="delivery && !loading && !error">

        <!-- Badge statut ──────────────────────────────────────────────────── -->
        <div class="delivery-page__meta">
          <span class="status-badge" [class]="'status-badge--' + delivery.status.toLowerCase()">
            {{ statusLabel(delivery.status) }}
          </span>
          <span class="meta-sep">·</span>
          <span class="meta-livreur">
            <mat-icon>directions_bike</mat-icon>
            {{ delivery.livreurName }}
          </span>
          <span *ngIf="delivery.distanceKm" class="meta-dist">
            <mat-icon>straighten</mat-icon>
            {{ delivery.distanceKm | number:'1.1-1' }} km
          </span>
        </div>

        <!-- Carte Google Maps avec polyline en temps réel ─────────────────── -->
        <app-delivery-map
          [deliveryId]="delivery.id"
          [clientLat]="delivery.clientLat"
          [clientLng]="delivery.clientLng"
          [livreurLat]="delivery.livreurLat"
          [livreurLng]="delivery.livreurLng"
          [clientName]="clientName"
          [mapHeight]="'500px'"
          (statusChange)="onDeliveryStatusChange($event)">
        </app-delivery-map>

        <!-- Livraison terminée ────────────────────────────────────────────── -->
        <div *ngIf="delivery.status === 'DELIVERED'" class="delivery-page__done">
          <mat-icon>check_circle</mat-icon>
          <p>Votre commande a été livrée !</p>
          <button mat-raised-button color="primary" (click)="backToReservations()">
            Voir mes réservations
          </button>
        </div>

      </ng-container>

      <!-- ── ID manquant ──────────────────────────────────────────────────── -->
      <div *ngIf="!deliveryId && !loading" class="delivery-page__empty">
        <mat-icon>local_shipping</mat-icon>
        <p>Livraison introuvable.</p>
        <button mat-raised-button type="button" (click)="backToReservations()">
          Retour aux réservations
        </button>
      </div>

    </main>
  `,
  styles: [`
    .delivery-page {
      max-width: 960px;
      margin: 0 auto;
      padding: 40px 16px 64px;
    }

    /* ── Header ─────────────────────────────────────────────────────────── */
    .delivery-page__header {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 20px;
    }
    .delivery-page__header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      color: #18230f;
    }
    .delivery-page__eyebrow {
      margin: 0 0 4px;
      color: #80b500;
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: .06em;
    }

    /* ── Meta ───────────────────────────────────────────────────────────── */
    .delivery-page__meta {
      display: flex;
      align-items: center;
      gap: .75rem;
      margin-bottom: 12px;
      font-size: .88rem;
      color: #64748b;
    }
    .meta-sep { color: #cbd5e1; }
    .meta-livreur,
    .meta-dist {
      display: flex;
      align-items: center;
      gap: .25rem;
    }
    .meta-livreur mat-icon,
    .meta-dist mat-icon {
      font-size: 1rem;
      width: 1rem;
      height: 1rem;
    }

    /* ── Status badge ───────────────────────────────────────────────────── */
    .status-badge {
      padding: .25rem .75rem;
      border-radius: 999px;
      font-size: .75rem;
      font-weight: 700;
      letter-spacing: .05em;
      text-transform: uppercase;
    }
    .status-badge--assigned               { background: #dbeafe; color: #1d4ed8; }
    .status-badge--pending                { background: #f3f4f6; color: #374151; }
    .status-badge--on_the_way_to_vendor   { background: #fef9c3; color: #854d0e; }
    .status-badge--arrived_at_vendor      { background: #fef3c7; color: #92400e; }
    .status-badge--picked_up              { background: #e0f2fe; color: #0369a1; }
    .status-badge--on_the_way_to_client   { background: #ede9fe; color: #5b21b6; }
    .status-badge--delivered              { background: #dcfce7; color: #15803d; }
    .status-badge--failed                 { background: #fee2e2; color: #b91c1c; }
    .status-badge--cancelled              { background: #f3f4f6; color: #6b7280; }

    /* ── Loading ────────────────────────────────────────────────────────── */
    .delivery-page__loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
      padding: 4rem 0;
      color: #64748b;
      p { margin: 0; }
    }

    /* ── Error ──────────────────────────────────────────────────────────── */
    .delivery-page__error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: .75rem;
      padding: 3rem 1rem;
      color: #b91c1c;
      mat-icon { font-size: 2.5rem; width: 2.5rem; height: 2.5rem; }
      p { margin: 0; }
    }

    /* ── Delivered banner ───────────────────────────────────────────────── */
    .delivery-page__done {
      margin-top: 16px;
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem 1.5rem;
      background: #dcfce7;
      border: 1px solid #86efac;
      border-radius: 12px;
      color: #15803d;
      font-weight: 600;

      mat-icon { font-size: 1.75rem; width: 1.75rem; height: 1.75rem; }
      p { margin: 0; flex: 1; }
    }

    /* ── Empty ──────────────────────────────────────────────────────────── */
    .delivery-page__empty {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 56px 16px;
      border: 1px solid rgba(128,181,0,.25);
      border-radius: 8px;
      color: #64748b;

      mat-icon { width: 40px; height: 40px; font-size: 40px; color: #80b500; }
    }

    @media (max-width: 600px) {
      .delivery-page__header { flex-direction: column; align-items: flex-start; }
    }
  `],
})
export class DeliveryPageComponent implements OnInit {

  deliveryId: number | null = null;
  delivery:   DeliveryResponseDTO | null = null;
  loading     = false;
  error:      string | null = null;

  // Filled once the delivery is loaded (used as label on the client marker)
  clientName = 'Destination';

  constructor(
    private route:           ActivatedRoute,
    private router:          Router,
    private deliveryService: DeliveryService,
    private cdr:             ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    const rawId    = this.route.snapshot.paramMap.get('id');
    const parsed   = rawId ? Number(rawId) : NaN;
    this.deliveryId = Number.isFinite(parsed) && parsed > 0 ? parsed : null;

    if (this.deliveryId) {
      this.loadDelivery(this.deliveryId);
    }
  }

  private loadDelivery(id: number): void {
    this.loading = true;
    this.error   = null;
    this.cdr.markForCheck();

    this.deliveryService.getById(id).subscribe({
      next: dto => {
        this.delivery  = dto;
        this.loading   = false;
        this.clientName = 'Adresse de livraison';
        this.cdr.markForCheck();
      },
      error: err => {
        this.loading = false;
        this.error   = err?.error?.message ?? 'Livraison introuvable.';
        this.cdr.markForCheck();
      },
    });
  }

  onDeliveryStatusChange(status: string | undefined): void {
    if (this.delivery && status && this.delivery.status !== status) {
      this.delivery = { ...this.delivery, status: status as DeliveryResponseDTO['status'] };
      this.cdr.markForCheck();
    }
  }

  statusLabel(status: DeliveryResponseDTO['status']): string {
    const labels: Record<DeliveryResponseDTO['status'], string> = {
      ASSIGNED:               'Assigné',
      PENDING:                'En attente',
      ON_THE_WAY_TO_VENDOR:   'En route (vendeur)',
      ARRIVED_AT_VENDOR:      'Arrivé chez le vendeur',
      PICKED_UP:              'Commande récupérée',
      ON_THE_WAY_TO_CLIENT:   'En route (client)',
      DELIVERED:              'Livré',
      FAILED:                 'Échoué',
      CANCELLED:              'Annulé',
    };
    return labels[status] ?? status;
  }

  backToReservations(): void {
    this.router.navigate(['/reservations']);
  }
}
