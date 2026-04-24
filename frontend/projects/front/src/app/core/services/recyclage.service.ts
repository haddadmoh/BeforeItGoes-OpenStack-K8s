import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { WasteLot } from '../models/waste-lot.model';
import { CollectionModel } from '../models/collection.model';
import { RecyclingRecord } from '../models/recycling-record.model';

import {
  CollectionConfirmationRequest,
  WasteSortingRequest,
  TreatmentEstimateResponse,
  StartTreatmentRequest,
  CompleteTreatmentRequest,
  DeliverWasteLotRequest,
  WasteLotReport
} from '../models/waste-lot.model';

@Injectable({
  providedIn: 'root',
})
export class RecyclageService {
  private apiUrl = 'http://localhost:8089/backend/api';

  constructor(private http: HttpClient) {}

  createWasteLot(payload: WasteLot): Observable<WasteLot> {
    return this.http.post<WasteLot>(`${this.apiUrl}/waste-lots`, payload);
  }

  getAllWasteLots(): Observable<WasteLot[]> {
    return this.http.get<WasteLot[]>(`${this.apiUrl}/waste-lots`);
  }

  getWasteLotById(id: number): Observable<WasteLot> {
    return this.http.get<WasteLot>(`${this.apiUrl}/waste-lots/${id}`);
  }

  getWasteLotsByVendor(vendorId: number): Observable<WasteLot[]> {
    return this.http.get<WasteLot[]>(`${this.apiUrl}/waste-lots/vendor/${vendorId}`);
  }

  assignPartner(wasteLotId: number, partnerId: number): Observable<WasteLot> {
    return this.http.put<WasteLot>(
      `${this.apiUrl}/waste-lots/${wasteLotId}/assign-partner/${partnerId}`,
      {}
    );
  }

  createCollection(wasteLotId: number, recyclePartnerId: number): Observable<CollectionModel> {
    return this.http.post<CollectionModel>(
      `${this.apiUrl}/collections?wasteLotId=${wasteLotId}&recyclePartnerId=${recyclePartnerId}`,
      {}
    );
  }

  getAllCollections(): Observable<CollectionModel[]> {
    return this.http.get<CollectionModel[]>(`${this.apiUrl}/collections`);
  }

  updateCollectionStatus(collectionId: number, status: string): Observable<CollectionModel> {
    return this.http.put<CollectionModel>(
      `${this.apiUrl}/collections/${collectionId}/status?status=${status}`,
      {}
    );
  }

  processWaste(wasteLotId: number, outputQuantity: number, processType: string): Observable<RecyclingRecord> {
    return this.http.post<RecyclingRecord>(
      `${this.apiUrl}/recycling/process?wasteLotId=${wasteLotId}&outputQuantity=${outputQuantity}&processType=${processType}`,
      {}
    );
  }

  getRecyclingRecordByWasteLotId(wasteLotId: number): Observable<RecyclingRecord> {
    return this.http.get<RecyclingRecord>(`${this.apiUrl}/recycling/waste-lot/${wasteLotId}`);
  }
getMyWasteLots(): Observable<WasteLot[]> {
  return this.http.get<WasteLot[]>(`${this.apiUrl}/waste-lots/my`);
}

updateWasteLot(id: number, payload: any) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}`, payload);
}

deleteWasteLot(id: number) {
  return this.http.delete(`${this.apiUrl}/waste-lots/${id}`);
}


getAssignedWasteLots() {
  return this.http.get<any[]>(`${this.apiUrl}/waste-lots/assigned-to-me`);
}

getProcessableWasteLots() {
  return this.http.get<any[]>(`${this.apiUrl}/waste-lots/processable`);
}

getMyCollections() {
  return this.http.get<any[]>(`${this.apiUrl}/collections/my`);
}

getAvailableWasteLots() {
  return this.http.get<any[]>(`${this.apiUrl}/waste-lots/available`);
}

claimWasteLot(wasteLotId: number) {
  return this.http.post(`${this.apiUrl}/waste-lots/${wasteLotId}/claim`, {});
}

getWasteLotConversation(wasteLotId: number) {
  return this.http.get<any[]>(`${this.apiUrl}/waste-lot-messages/${wasteLotId}`);
}

sendWasteLotMessage(wasteLotId: number, content: string) {
  return this.http.post(`${this.apiUrl}/waste-lot-messages/${wasteLotId}`, { content });
}




confirmCollection(id: number, payload: CollectionConfirmationRequest) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}/collect`, payload);
}

sortWasteLot(id: number, payload: WasteSortingRequest) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}/sort`, payload);
}

estimateTreatment(id: number) {
  return this.http.post<TreatmentEstimateResponse>(`${this.apiUrl}/waste-lots/${id}/estimate-treatment`, {});
}

startTreatment(id: number, payload: StartTreatmentRequest) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}/start-treatment`, payload);
}

completeTreatment(id: number, payload: CompleteTreatmentRequest) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}/complete-treatment`, payload);
}

deliverWasteLot(id: number, payload: DeliverWasteLotRequest) {
  return this.http.put(`${this.apiUrl}/waste-lots/${id}/deliver`, payload);
}

getWasteLotReport(id: number) {
  return this.http.get<WasteLotReport>(`${this.apiUrl}/waste-lots/${id}/report`);
}
}