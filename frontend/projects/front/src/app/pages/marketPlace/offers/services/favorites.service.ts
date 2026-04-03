// services/favorites.service.ts
import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { FavoriteResponseDTO } from '../models/favorite.model';

@Injectable({ providedIn: 'root' })
export class FavoritesService {

  private readonly BASE_URL = 'http://localhost:8089/backend/favorites';

  // ✅ Signal — liste des offerId favoris du client
  private favoriteIds = signal<Set<number>>(new Set());

  // ✅ Signal — liste complète des favoris
  favorites = signal<FavoriteResponseDTO[]>([]);

  // ✅ Computed — nombre de favoris
  favoritesCount = computed(() => this.favoriteIds().size);

  constructor(private http: HttpClient) {}

  // ── Charger les favoris ───────────────────────────────
  loadMyFavorites(): Observable<FavoriteResponseDTO[]> {
    return this.http.get<FavoriteResponseDTO[]>(this.BASE_URL).pipe(
      tap(favs => {
        this.favorites.set(favs);
        this.favoriteIds.set(new Set(favs.map(f => f.offerId)));
      })
    );
  }

  // ── Vérifier si une offre est favorite ───────────────
  isFavorite(offerId: number): boolean {
    return this.favoriteIds().has(offerId);
  }

  // ── Ajouter aux favoris ───────────────────────────────
  addToFavorites(offerId: number): Observable<FavoriteResponseDTO> {
    return this.http.post<FavoriteResponseDTO>(
      `${this.BASE_URL}/${offerId}`, {}
    ).pipe(
      tap(fav => {
        // Mettre à jour les signals localement
        this.favorites.update(list => [...list, fav]);
        this.favoriteIds.update(ids => new Set([...ids, offerId]));
      })
    );
  }

  // ── Supprimer des favoris ─────────────────────────────
  removeFromFavorites(offerId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.BASE_URL}/${offerId}`
    ).pipe(
      tap(() => {
        this.favorites.update(list =>
          list.filter(f => f.offerId !== offerId)
        );
        this.favoriteIds.update(ids => {
          const newIds = new Set(ids);
          newIds.delete(offerId);
          return newIds;
        });
      })
    );
  }

  // ── Toggle favori ─────────────────────────────────────
  toggleFavorite(offerId: number): Observable<FavoriteResponseDTO | void> {
    if (this.isFavorite(offerId)) {
      return this.removeFromFavorites(offerId);
    } else {
      return this.addToFavorites(offerId);
    }
  }
}