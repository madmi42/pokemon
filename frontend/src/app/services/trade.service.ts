import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TradeOffer } from '../models/models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TradeService {
  private baseUrl = `${environment.apiUrl}/trades`;
  constructor(private http: HttpClient) {}

  getMyTrades() { return this.http.get<TradeOffer[]>(this.baseUrl); }
  getTrade(id: number) { return this.http.get<TradeOffer>(`${this.baseUrl}/${id}`); }

  createOffer(receiverId: number, offeredCardIds: number[], requestedCardIds: number[], message: string) {
    return this.http.post<TradeOffer>(this.baseUrl, { receiverId, offeredCardIds, requestedCardIds, message });
  }

  respondToOffer(id: number, accept: boolean) {
    return this.http.put<TradeOffer>(`${this.baseUrl}/${id}/respond`, { accept });
  }

  cancelOffer(id: number) {
    return this.http.put<TradeOffer>(`${this.baseUrl}/${id}/cancel`, {});
  }
}
