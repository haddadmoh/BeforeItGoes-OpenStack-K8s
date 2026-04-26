import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { FavoriteResponseDTO } from '../models/favorite.model';
import { environment } from '../../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FavoritesService {

  private readonly BASE_URL = `${environment.apiBaseUrl}/favorites`;

  private favoriteIds = signal<Set<number>>(new Set());
  favorites = signal<FavoriteResponseDTO[]>([]);
  favoritesCount = computed(() => this.favoriteIds().size);

  constructor(private http: HttpClient) {}

  loadMyFavorites(): Observable<FavoriteResponseDTO[]> {
    return this.http.get<FavoriteResponseDTO[]>(this.BASE_URL).pipe(
      tap(favs => {
        this.favorites.set(favs);
        this.favoriteIds.set(new Set(favs.map(f => f.offerId)));
      })
    );
  }

  isFavorite(offerId: number): boolean {
    return this.favoriteIds().has(offerId);
  }

  addToFavorites(offerId: number): Observable<FavoriteResponseDTO> {
    return this.http.post<FavoriteResponseDTO>(
      `${this.BASE_URL}/${offerId}`, {}
    ).pipe(
      tap(fav => {
        this.favorites.update(list => [...list, fav]);
        this.favoriteIds.update(ids => new Set([...ids, offerId]));
      })
    );
  }

  removeFromFavorites(offerId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.BASE_URL}/${offerId}`
    ).pipe(
      tap(() => {
        this.favorites.update(list => list.filter(f => f.offerId !== offerId));
        this.favoriteIds.update(ids => {
          const newIds = new Set(ids);
          newIds.delete(offerId);
          return newIds;
        });
      })
    );
  }

  toggleFavorite(offerId: number): Observable<FavoriteResponseDTO | void> {
    if (this.isFavorite(offerId)) {
      return this.removeFromFavorites(offerId);
    } else {
      return this.addToFavorites(offerId);
    }
  }
}
