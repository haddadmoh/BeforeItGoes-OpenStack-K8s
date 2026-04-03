// favorites/favorites.component.ts
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FavoritesService } from '../offers/services/favorites.service';
import { FavoriteResponseDTO } from '../offers/models/favorite.model';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-favorites',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './favorites.component.html',
  styleUrls: ['./favorites.component.scss'],
})
export class FavoritesComponent implements OnInit {
  loading = false;

  constructor(
    public favoritesService: FavoritesService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loading = true;
    this.favoritesService.loadMyFavorites().subscribe({
      next: () => {
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  onRemove(offerId: number): void {
    this.favoritesService.removeFromFavorites(offerId).subscribe({
      next: () => {
        this.snackBar.open('🤍 Removed from favorites', 'Close', { duration: 2000 });
      },
      error: () => {
        this.snackBar.open('Error removing favorite', 'Close', {
          duration: 3000,
          panelClass: 'snack-error',
        });
      },
    });
  }

  getDiscount(fav: FavoriteResponseDTO): number {
    return Math.round(((fav.originalPrice - fav.discountedPrice) / fav.originalPrice) * 100);
  }

  formatTnd(value: number): string {
    return `${value.toFixed(3)}TND`;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active',
      SOLD_OUT: 'Sold Out',
      EXPIRED: 'Expired',
      CANCELLED: 'Cancelled',
    };
    return map[status] ?? status;
  }

  getCategoryIcon(category: string): string {
    const map: Record<string, string> = {
      BAKERY: 'bakery_dining',
      PASTRY: 'cake',
      RESTAURANT: 'restaurant',
      SUPERMARKET: 'local_grocery_store',
      FRUITS_VEGETABLES: 'eco',
    };
    return map[category] ?? 'category';
  }
}
