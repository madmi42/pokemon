import { Component, OnInit } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CardService } from '../../services/card.service';
import { PokemonCard, PagedResult } from '../../models/models';

@Component({
  selector: 'app-marketplace',
  template: `
    <div class="page">
      <h1 class="page-title">Marketplace</h1>

      <div class="filters">
        <input [formControl]="searchCtrl" placeholder="Search Pokémon..." />
        <select [formControl]="typeCtrl">
          <option value="">All Types</option>
          <option *ngFor="let t of types">{{ t }}</option>
        </select>
        <select [formControl]="rarityCtrl">
          <option value="">All Rarities</option>
          <option *ngFor="let r of rarities">{{ r }}</option>
        </select>
        <select [formControl]="conditionCtrl">
          <option value="">All Conditions</option>
          <option *ngFor="let c of conditions">{{ c }}</option>
        </select>
      </div>

      <div *ngIf="loading" class="loading">Loading cards...</div>

      <div class="cards-grid" *ngIf="!loading">
        <a class="poke-card" *ngFor="let card of cards" [routerLink]="['/cards', card.id]">
          <img class="card-img" [src]="card.imageUrl" [alt]="card.name"
               (error)="onImgError($event)" />
          <div class="card-body">
            <div class="card-name">{{ card.name }}</div>
            <div class="card-set">{{ card.set }}</div>
            <div style="margin-bottom:6px;">
              <span class="badge" [class]="typeClass(card.type)">{{ card.type }}</span>
              <span class="badge" [class]="rarityClass(card.rarity)" style="margin-left:4px;">
                {{ card.rarity === 'Holo Rare' ? '★ Holo' : card.rarity }}
              </span>
            </div>
            <div class="card-footer">
              <span class="card-value">\${{ card.estimatedValue }}</span>
              <span style="font-size:11px;color:var(--text-muted);">{{ card.condition }}</span>
            </div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">by {{ card.owner.username }}</div>
          </div>
        </a>
      </div>

      <div *ngIf="!loading && cards.length === 0" class="empty">
        <div style="font-size:32px;">🃏</div>
        <p>No cards found. Try adjusting your filters.</p>
      </div>

      <div class="pagination" *ngIf="result && result.totalPages > 1">
        <button class="btn btn-outline" (click)="prevPage()" [disabled]="page === 1">← Prev</button>
        <span>Page {{ page }} of {{ result.totalPages }}</span>
        <button class="btn btn-outline" (click)="nextPage()" [disabled]="page >= result.totalPages">Next →</button>
      </div>
    </div>
  `
})
export class MarketplaceComponent implements OnInit {
  cards: PokemonCard[] = [];
  result: PagedResult<PokemonCard> | null = null;
  loading = false;
  page = 1;

  searchCtrl = this.fb.control('');
  typeCtrl = this.fb.control('');
  rarityCtrl = this.fb.control('');
  conditionCtrl = this.fb.control('');

  types = ['Fire','Water','Grass','Lightning','Psychic','Fighting','Colorless','Darkness','Metal'];
  rarities = ['Holo Rare','Rare','Uncommon','Common','Secret Rare','Ultra Rare'];
  conditions = ['Near Mint','Lightly Played','Moderately Played','Heavily Played','Damaged'];

  constructor(private cardService: CardService, private fb: FormBuilder) {}

  ngOnInit() {
    this.loadCards();
    [this.searchCtrl, this.typeCtrl, this.rarityCtrl, this.conditionCtrl].forEach(ctrl => {
      ctrl.valueChanges.pipe(debounceTime(350), distinctUntilChanged())
        .subscribe(() => { this.page = 1; this.loadCards(); });
    });
  }

  loadCards() {
    this.loading = true;
    this.cardService.getCards({
      name: this.searchCtrl.value || undefined,
      type: this.typeCtrl.value || undefined,
      rarity: this.rarityCtrl.value || undefined,
      condition: this.conditionCtrl.value || undefined,
      page: this.page
    }).subscribe({
      next: r => { this.result = r; this.cards = r.items; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  prevPage() { if (this.page > 1) { this.page--; this.loadCards(); } }
  nextPage() { if (this.result && this.page < this.result.totalPages) { this.page++; this.loadCards(); } }

  typeClass(t: string) {
    const map: Record<string,string> = { Fire:'badge-fire', Water:'badge-water', Grass:'badge-grass', Lightning:'badge-lightning', Psychic:'badge-psychic' };
    return map[t] || 'badge-common';
  }
  rarityClass(r: string) { return r === 'Holo Rare' ? 'badge-holo' : 'badge-common'; }
  onImgError(event: Event) {
    (event.target as HTMLImageElement).src = 'https://placehold.co/200x200?text=Card';
  }
}
