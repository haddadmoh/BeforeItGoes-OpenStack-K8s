import {
  Component, Input, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription } from 'rxjs';
import {
  AiService,
  AiPricingResponse,
  AiRecommendedOffer,
  AiDispatchResponse,
  AiEtaResponse,
  AiEtaRequest,
} from '../services/ai.service';

@Component({
  selector: 'app-ai-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
<div class="ai-panel">
  <div class="ai-panel__title">
    <mat-icon class="ai-icon">auto_awesome</mat-icon>
    AI Insights
  </div>

  <div class="ai-buttons">

    <!-- ── 1. Pricing ─────────────────────────────────────────── -->
    <button *ngIf="offerId"
            class="ai-btn ai-btn--pricing"
            (click)="loadPricing()"
            [disabled]="loadingPricing">
      <mat-spinner *ngIf="loadingPricing" diameter="16"></mat-spinner>
      <span *ngIf="!loadingPricing">💡</span>
      AI Pricing
    </button>

    <!-- ── 2. Recommendations ─────────────────────────────────── -->
    <button *ngIf="userId"
            class="ai-btn ai-btn--recommend"
            (click)="loadRecommendations()"
            [disabled]="loadingRecommend">
      <mat-spinner *ngIf="loadingRecommend" diameter="16"></mat-spinner>
      <span *ngIf="!loadingRecommend">📍</span>
      AI Recommend
    </button>

    <!-- ── 3. Dispatch ────────────────────────────────────────── -->
    <button *ngIf="reservationId"
            class="ai-btn ai-btn--dispatch"
            (click)="loadDispatch()"
            [disabled]="loadingDispatch">
      <mat-spinner *ngIf="loadingDispatch" diameter="16"></mat-spinner>
      <span *ngIf="!loadingDispatch">🚚</span>
      Assign Driver
    </button>

    <!-- ── 4. ETA ─────────────────────────────────────────────── -->
    <button *ngIf="etaRequest"
            class="ai-btn ai-btn--eta"
            (click)="loadEta()"
            [disabled]="loadingEta">
      <mat-spinner *ngIf="loadingEta" diameter="16"></mat-spinner>
      <span *ngIf="!loadingEta">⏱</span>
      Get ETA
    </button>
  </div>

  <!-- ── Results ─────────────────────────────────────────────────── -->

  <!-- Pricing result -->
  <div *ngIf="pricing" class="ai-result ai-result--pricing">
    <div class="ai-result__header">
      <span class="ai-result__icon">💡</span>
      <strong>AI Pricing Suggestion</strong>
      <span class="ai-badge ai-badge--{{ pricing.demandLevel.toLowerCase() }}">
        {{ pricing.demandLevel }} demand
      </span>
      <span *ngIf="pricing.peakHours" class="ai-badge ai-badge--peak">⚡ Peak hours</span>
    </div>
    <div class="ai-result__body">
      <div class="price-row">
        <span class="price-label">Current price</span>
        <span class="price-val">{{ pricing.currentPrice | number:'1.2-2' }} TND</span>
      </div>
      <div class="price-row price-row--suggested">
        <span class="price-label">Suggested price</span>
        <span class="price-val price-suggested">
          {{ pricing.suggestedPrice | number:'1.2-2' }} TND
          <span class="price-delta"
                [class.price-delta--up]="pricing.changePercent > 0"
                [class.price-delta--down]="pricing.changePercent < 0">
            {{ pricing.changePercent > 0 ? '+' : '' }}{{ pricing.changePercent | number:'1.0-2' }}%
          </span>
        </span>
      </div>
      <p class="ai-reason">{{ pricing.reason }}</p>
    </div>
  </div>
  <div *ngIf="pricingError" class="ai-error">❌ {{ pricingError }}</div>

  <!-- Recommendations result -->
  <div *ngIf="recommendations?.length" class="ai-result ai-result--recommend">
    <div class="ai-result__header">
      <span class="ai-result__icon">📍</span>
      <strong>Top 5 Recommendations for You</strong>
    </div>
    <div class="rec-list">
      <div *ngFor="let rec of recommendations; let i = index" class="rec-item">
        <div class="rec-rank">{{ i + 1 }}</div>
        <img *ngIf="rec.imageUrl" [src]="rec.imageUrl" class="rec-img" [alt]="rec.title" />
        <div *ngIf="!rec.imageUrl" class="rec-img rec-img--placeholder">🍽️</div>
        <div class="rec-info">
          <span class="rec-title">{{ rec.title }}</span>
          <span class="rec-vendor">{{ rec.vendorName }}</span>
          <span class="rec-reason">{{ rec.matchReason }}</span>
        </div>
        <div class="rec-meta">
          <span class="rec-price">{{ rec.discountedPrice | number:'1.2-2' }} TND</span>
          <span class="rec-score">Score: {{ rec.score | number:'1.0-0' }}%</span>
        </div>
      </div>
    </div>
  </div>
  <div *ngIf="recommendError" class="ai-error">❌ {{ recommendError }}</div>

  <!-- Dispatch result -->
  <div *ngIf="dispatch" class="ai-result ai-result--dispatch">
    <div class="ai-result__header">
      <span class="ai-result__icon">🚚</span>
      <strong>Driver Assignment</strong>
    </div>
    <div class="ai-result__body">
      <div class="dispatch-grid">
        <div class="dispatch-item">
          <span class="dispatch-label">Driver</span>
          <span class="dispatch-val">{{ dispatch.driverName }}</span>
        </div>
        <div class="dispatch-item">
          <span class="dispatch-label">Rating</span>
          <span class="dispatch-val">⭐ {{ dispatch.driverRating | number:'1.1-1' }}/5</span>
        </div>
        <div class="dispatch-item">
          <span class="dispatch-label">Distance</span>
          <span class="dispatch-val">{{ dispatch.distanceKm | number:'1.1-1' }} km</span>
        </div>
        <div class="dispatch-item">
          <span class="dispatch-label">ETA</span>
          <span class="dispatch-val">{{ dispatch.durationMinutes }} min</span>
        </div>
        <div class="dispatch-item">
          <span class="dispatch-label">Delivery fee</span>
          <span class="dispatch-val">{{ dispatch.deliveryFee | number:'1.2-2' }} TND</span>
        </div>
      </div>
      <p class="ai-reason ai-reason--route">🗺️ {{ dispatch.routeExplanation }}</p>
      <p class="ai-reason">{{ dispatch.selectionReason }}</p>
    </div>
  </div>
  <div *ngIf="dispatchError" class="ai-error">❌ {{ dispatchError }}</div>

  <!-- ETA result -->
  <div *ngIf="eta" class="ai-result ai-result--eta">
    <div class="ai-result__header">
      <span class="ai-result__icon">⏱</span>
      <strong>Estimated Time of Arrival</strong>
    </div>
    <div class="ai-result__body">
      <div class="eta-big">{{ eta.finalEtaFormatted }}</div>
      <div class="eta-grid">
        <div class="eta-item">
          <span class="eta-label">Distance</span>
          <span class="eta-val">{{ eta.distanceKm | number:'1.1-1' }} km</span>
        </div>
        <div class="eta-item">
          <span class="eta-label">Travel</span>
          <span class="eta-val">{{ eta.baseDurationMinutes }} min</span>
        </div>
        <div class="eta-item">
          <span class="eta-label">Preparation</span>
          <span class="eta-val">{{ eta.preparationMinutes }} min</span>
        </div>
      </div>
      <p class="ai-reason">{{ eta.explanation }}</p>
      <p class="ai-routing">🔁 {{ eta.routingMethod }}</p>
    </div>
  </div>
  <div *ngIf="etaError" class="ai-error">❌ {{ etaError }}</div>

</div>
  `,
  styles: [`
    .ai-panel {
      background: #1e1e2e;
      border: 1px solid #313244;
      border-radius: 12px;
      padding: 1.25rem;
      margin-top: 1.25rem;
    }
    .ai-panel__title {
      display: flex; align-items: center; gap: .5rem;
      font-size: .95rem; font-weight: 700; color: #cba6f7;
      margin-bottom: 1rem;
    }
    .ai-icon { font-size: 1.1rem; color: #cba6f7; }

    .ai-buttons { display: flex; flex-wrap: wrap; gap: .6rem; margin-bottom: 1rem; }
    .ai-btn {
      display: flex; align-items: center; gap: .4rem;
      padding: .45rem 1rem; border-radius: 8px;
      font-size: .82rem; font-weight: 600; cursor: pointer;
      border: none; transition: opacity .2s;
    }
    .ai-btn:disabled { opacity: .55; cursor: not-allowed; }
    .ai-btn--pricing  { background: #f9e2af; color: #1e1e2e; }
    .ai-btn--recommend { background: #a6e3a1; color: #1e1e2e; }
    .ai-btn--dispatch { background: #89dceb; color: #1e1e2e; }
    .ai-btn--eta      { background: #cba6f7; color: #1e1e2e; }
    .ai-btn:hover:not(:disabled) { opacity: .85; }

    .ai-result {
      border-radius: 10px; padding: 1rem; margin-top: .75rem;
    }
    .ai-result--pricing   { background: rgba(249,226,175,.08); border: 1px solid #f9e2af33; }
    .ai-result--recommend { background: rgba(166,227,161,.08); border: 1px solid #a6e3a133; }
    .ai-result--dispatch  { background: rgba(137,220,235,.08); border: 1px solid #89dceb33; }
    .ai-result--eta       { background: rgba(203,166,247,.08); border: 1px solid #cba6f733; }

    .ai-result__header {
      display: flex; align-items: center; gap: .5rem;
      margin-bottom: .75rem; flex-wrap: wrap;
    }
    .ai-result__icon { font-size: 1rem; }
    .ai-result__header strong { color: #cdd6f4; font-size: .9rem; }

    .ai-badge {
      padding: .15rem .5rem; border-radius: 999px;
      font-size: .7rem; font-weight: 700;
    }
    .ai-badge--high   { background: #f38ba8; color: #1e1e2e; }
    .ai-badge--medium { background: #f9e2af; color: #1e1e2e; }
    .ai-badge--low    { background: #a6e3a1; color: #1e1e2e; }
    .ai-badge--peak   { background: #fab387; color: #1e1e2e; }

    .price-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: .4rem .5rem; border-radius: 6px;
      font-size: .88rem; color: #cdd6f4; margin-bottom: .35rem;
    }
    .price-row--suggested { background: rgba(255,255,255,.04); }
    .price-label { color: #6c7086; }
    .price-val { font-weight: 600; }
    .price-suggested { color: #f9e2af; }
    .price-delta { font-size: .75rem; margin-left: .4rem; font-weight: 700; }
    .price-delta--up   { color: #f38ba8; }
    .price-delta--down { color: #a6e3a1; }

    .ai-reason {
      font-size: .8rem; color: #7f849c; margin-top: .6rem; line-height: 1.5;
    }
    .ai-reason--route { color: #89b4fa; }
    .ai-routing { font-size: .75rem; color: #45475a; margin-top: .3rem; }

    /* Recommendations */
    .rec-list { display: flex; flex-direction: column; gap: .5rem; }
    .rec-item {
      display: flex; align-items: center; gap: .75rem;
      padding: .5rem; background: rgba(255,255,255,.03); border-radius: 8px;
    }
    .rec-rank {
      width: 22px; height: 22px; border-radius: 50%;
      background: #313244; color: #cdd6f4;
      display: flex; align-items: center; justify-content: center;
      font-size: .75rem; font-weight: 700; flex-shrink: 0;
    }
    .rec-img {
      width: 40px; height: 40px; border-radius: 6px;
      object-fit: cover; flex-shrink: 0;
    }
    .rec-img--placeholder {
      display: flex; align-items: center; justify-content: center;
      background: #313244; font-size: 1.1rem;
    }
    .rec-info { flex: 1; min-width: 0; }
    .rec-title { display: block; font-size: .85rem; font-weight: 600; color: #cdd6f4; }
    .rec-vendor { display: block; font-size: .75rem; color: #6c7086; }
    .rec-reason { display: block; font-size: .73rem; color: #a6e3a1; }
    .rec-meta { text-align: right; flex-shrink: 0; }
    .rec-price { display: block; font-size: .85rem; font-weight: 700; color: #f9e2af; }
    .rec-score { display: block; font-size: .72rem; color: #6c7086; }

    /* Dispatch */
    .dispatch-grid {
      display: grid; grid-template-columns: 1fr 1fr;
      gap: .4rem; margin-bottom: .5rem;
    }
    .dispatch-item {
      display: flex; flex-direction: column;
      padding: .4rem .5rem; background: rgba(255,255,255,.03); border-radius: 6px;
    }
    .dispatch-label { font-size: .72rem; color: #6c7086; }
    .dispatch-val { font-size: .9rem; font-weight: 600; color: #cdd6f4; }

    /* ETA */
    .eta-big {
      font-size: 2rem; font-weight: 800; color: #cba6f7;
      text-align: center; padding: .5rem 0;
    }
    .eta-grid {
      display: flex; gap: .5rem; justify-content: center; margin-bottom: .5rem;
    }
    .eta-item {
      display: flex; flex-direction: column; align-items: center;
      padding: .4rem .75rem; background: rgba(255,255,255,.03); border-radius: 8px;
    }
    .eta-label { font-size: .7rem; color: #6c7086; }
    .eta-val { font-size: .9rem; font-weight: 600; color: #cdd6f4; }

    .ai-error {
      padding: .6rem .8rem; border-radius: 8px;
      background: rgba(243,139,168,.1); color: #f38ba8;
      font-size: .82rem; margin-top: .5rem;
    }
  `],
})
export class AiPanelComponent implements OnDestroy {

  /** Set for Pricing button */
  @Input() offerId: number | null = null;
  /** Set for Recommendations button */
  @Input() userId: number | null = null;
  /** Set for Dispatch button */
  @Input() reservationId: number | null = null;
  /** Set for ETA button (pass origin/dest coords + prep time) */
  @Input() etaRequest: AiEtaRequest | null = null;

  // ── State ────────────────────────────────────────────────────────────────

  loadingPricing  = false;
  loadingRecommend = false;
  loadingDispatch = false;
  loadingEta      = false;

  pricing:         AiPricingResponse | null   = null;
  recommendations: AiRecommendedOffer[] | null = null;
  dispatch:        AiDispatchResponse | null  = null;
  eta:             AiEtaResponse | null        = null;

  pricingError:    string | null = null;
  recommendError:  string | null = null;
  dispatchError:   string | null = null;
  etaError:        string | null = null;

  private subs = new Subscription();

  constructor(private aiService: AiService, private cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void { this.subs.unsubscribe(); }

  loadPricing(): void {
    if (!this.offerId) return;
    this.loadingPricing = true;
    this.pricing = null;
    this.pricingError = null;
    this.cdr.markForCheck();

    this.subs.add(
      this.aiService.getPricing(this.offerId).subscribe({
        next: res => {
          this.pricing = res;
          this.loadingPricing = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.pricingError = err?.error?.message || 'Failed to load AI pricing.';
          this.loadingPricing = false;
          this.cdr.markForCheck();
        },
      }),
    );
  }

  loadRecommendations(): void {
    if (!this.userId) return;
    this.loadingRecommend = true;
    this.recommendations = null;
    this.recommendError = null;
    this.cdr.markForCheck();

    this.subs.add(
      this.aiService.getRecommendations(this.userId).subscribe({
        next: res => {
          this.recommendations = res;
          this.loadingRecommend = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.recommendError = err?.error?.message || 'Failed to load recommendations.';
          this.loadingRecommend = false;
          this.cdr.markForCheck();
        },
      }),
    );
  }

  loadDispatch(): void {
    if (!this.reservationId) return;
    this.loadingDispatch = true;
    this.dispatch = null;
    this.dispatchError = null;
    this.cdr.markForCheck();

    this.subs.add(
      this.aiService.dispatch(this.reservationId).subscribe({
        next: res => {
          this.dispatch = res;
          this.loadingDispatch = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.dispatchError = err?.error?.message || 'Failed to dispatch driver.';
          this.loadingDispatch = false;
          this.cdr.markForCheck();
        },
      }),
    );
  }

  loadEta(): void {
    if (!this.etaRequest) return;
    this.loadingEta = true;
    this.eta = null;
    this.etaError = null;
    this.cdr.markForCheck();

    this.subs.add(
      this.aiService.computeEta(this.etaRequest).subscribe({
        next: res => {
          this.eta = res;
          this.loadingEta = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.etaError = err?.error?.message || 'Failed to compute ETA.';
          this.loadingEta = false;
          this.cdr.markForCheck();
        },
      }),
    );
  }
}
