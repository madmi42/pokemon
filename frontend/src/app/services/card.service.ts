import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { CardSearchParams, PagedResult, PokemonCard } from '../models/models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CardService {
  private baseUrl = `${environment.apiUrl}/cards`;
  constructor(private http: HttpClient) {}

  getCards(params: CardSearchParams = {}) {
    let p = new HttpParams();
    Object.entries(params).forEach(([k, v]) => { if (v != null && v !== '') p = p.set(k, String(v)); });
    return this.http.get<PagedResult<PokemonCard>>(this.baseUrl, { params: p });
  }

  getCard(id: number) {
    return this.http.get<PokemonCard>(`${this.baseUrl}/${id}`);
  }

  getUserCards(userId: number) {
    return this.http.get<PokemonCard[]>(`${this.baseUrl}/user/${userId}`);
  }

  createCard(card: {
    name: string; set: string; rarity: string; type: string;
    condition: string; imageUrl: string; estimatedValue: number; description: string;
  }) {
    return this.http.post<PokemonCard>(this.baseUrl, card);
  }

  updateCard(id: number, updates: Partial<PokemonCard & { isAvailableForTrade: boolean }>) {
    return this.http.put<PokemonCard>(`${this.baseUrl}/${id}`, updates);
  }

  deleteCard(id: number) {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
