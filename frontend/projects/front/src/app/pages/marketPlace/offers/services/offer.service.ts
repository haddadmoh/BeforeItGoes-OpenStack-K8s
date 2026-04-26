import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  OfferRequestDTO,
  OfferResponseDTO,
  OfferPageResponseDTO,
  OfferItemResponseDTO,
} from '../models/offer.model';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly baseUrl = `${environment.apiBaseUrl}/offers`;

  constructor(private http: HttpClient) {}

  private normalizeBadges(raw: unknown): string[] {
    const toLabel = (badge: unknown): string => {
      if (typeof badge === 'string') {
        return badge.trim();
      }

      if (!badge || typeof badge !== 'object') {
        return '';
      }

      const source = badge as Record<string, unknown>;
      const label =
        source['label'] ??
        source['name'] ??
        source['title'] ??
        source['badgeName'] ??
        source['badgeType'] ??
        source['type'] ??
        source['code'] ??
        source['value'];

      return typeof label === 'string' ? label.trim() : '';
    };

    if (Array.isArray(raw)) {
      return raw.map((badge) => toLabel(badge)).filter((badge) => badge.length > 0);
    }

    const single = toLabel(raw);
    return single ? [single] : [];
  }

  private normalizeOfferItem(rawItem: unknown): OfferItemResponseDTO {
    const source = (rawItem ?? {}) as Record<string, unknown>;
    return {
      id: Number(source['id'] ?? 0),
      name: String(source['name'] ?? ''),
      quantity: Number(source['quantity'] ?? 0),
    };
  }

  private normalizeOffer(rawOffer: unknown): OfferResponseDTO {
    const source = (rawOffer ?? {}) as Record<string, unknown>;
    const vendorSource =
      source['vendor'] && typeof source['vendor'] === 'object'
        ? (source['vendor'] as Record<string, unknown>)
        : null;

    const rawItems =
      source['items'] ??
      source['offerItems'] ??
      source['basketItems'] ??
      source['itemDtos'] ??
      source['offerItemDtos'];

    const items = Array.isArray(rawItems)
      ? rawItems.map((item) => this.normalizeOfferItem(item))
      : [];

    const vendorBadges = this.normalizeBadges(
      source['vendorBadges'] ??
        source['badges'] ??
        source['vendorBadgeList'] ??
        source['vendorBadge'] ??
        source['badge'] ??
        vendorSource?.['vendorBadges'] ??
        vendorSource?.['badges'] ??
        vendorSource?.['vendorBadge'] ??
        vendorSource?.['badge'],
    );

    return {
      ...(source as unknown as OfferResponseDTO),
      vendorName:
        typeof source['vendorName'] === 'string'
          ? source['vendorName']
          : typeof source['storeName'] === 'string'
            ? source['storeName']
            : typeof vendorSource?.['fullName'] === 'string'
              ? vendorSource['fullName']
              : typeof vendorSource?.['name'] === 'string'
                ? vendorSource['name']
                : undefined,
      vendorBadge: vendorBadges[0] ?? null,
      vendorBadges,
      items,
    };
  }

  // ? Pagine + search + filter - CLIENT (toutes les offres)
  getOffers(
    page: number = 0,
    size: number = 9,
    search?: string,
    status?: string,
  ): Observable<OfferPageResponseDTO> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());

    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);

    return this.http.get<OfferPageResponseDTO>(this.baseUrl, { params }).pipe(
      map((page) => ({
        ...page,
        content: (page.content ?? []).map((offer) => this.normalizeOffer(offer)),
      })),
    );
  }

  // ? Pagine + search + filter - VENDOR (ses propres offres)
  getMyOffers(
    page: number = 0,
    size: number = 9,
    search?: string,
    status?: string,
  ): Observable<OfferPageResponseDTO> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());

    if (search && search.trim()) params = params.set('search', search.trim());
    if (status && status !== 'ALL') params = params.set('status', status);

    return this.http.get<OfferPageResponseDTO>(`${this.baseUrl}/my`, { params }).pipe(
      map((page) => ({
        ...page,
        content: (page.content ?? []).map((offer) => this.normalizeOffer(offer)),
      })),
    );
  }

  // -- Autres methodes existantes --

  getOfferById(id: number): Observable<OfferResponseDTO> {
    return this.http
      .get<OfferResponseDTO>(`${this.baseUrl}/${id}`)
      .pipe(map((offer) => this.normalizeOffer(offer)));
  }

  createOffer(offer: OfferRequestDTO, image?: File): Observable<OfferResponseDTO> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(offer)], { type: 'application/json' }));
    if (image) formData.append('imageUrl', image);
    return this.http
      .post<OfferResponseDTO>(this.baseUrl, formData)
      .pipe(map((createdOffer) => this.normalizeOffer(createdOffer)));
  }

  updateOffer(
    id: number,
    offer: Partial<OfferRequestDTO>,
    image?: File,
  ): Observable<OfferResponseDTO> {
    const formData = new FormData();
    formData.append('data', new Blob([JSON.stringify(offer)], { type: 'application/json' }));
    if (image) formData.append('imageUrl', image);
    return this.http
      .put<OfferResponseDTO>(`${this.baseUrl}/${id}`, formData)
      .pipe(map((updatedOffer) => this.normalizeOffer(updatedOffer)));
  }

  deleteOffer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
