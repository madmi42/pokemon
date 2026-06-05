import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CardService } from '../../services/card.service';
import { PokemonCard } from '../../models/models';

@Component({
  selector: 'app-profile',
  template: `
    <div class="page">
      <div class="profile-hero" *ngIf="cards.length > 0 || !loading">
        <div class="profile-avatar-lg">{{ initials }}</div>
        <div>
          <div class="profile-name">{{ username }}</div>
          <div class="profile-stats">
            <span>{{ cards.length }} cards listed</span>
          </div>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-box">
          <div class="stat-num">{{ cards.length }}</div>
          <div class="stat-lbl">Cards Listed</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:#16a34a;">{{ availableCount }}</div>
          <div class="stat-lbl">Available for Trade</div>
        </div>
        <div class="stat-box">
          <div class="stat-num" style="color:#854d0e;">\${{ totalValue | number:'1.0-0' }}</div>
          <div class="stat-lbl">Collection Value</div>
        </div>
      </div>

      <h2 style="font-size:18px;font-weight:700;margin-bottom:14px;">Collection</h2>

      <div *ngIf="loading" class="loading">Loading collection...</div>

      <div class="cards-grid" *ngIf="!loading">
        <a class="poke-card" *ngFor="let card of cards" [routerLink]="['/cards', card.id]">
          <img class="card-img" [src]="card.imageUrl" [alt]="card.name"
               (error)="onImgError($event)" />
          <div class="card-body">
            <div class="card-name">{{ card.name }}</div>
            <div class="card-set">{{ card.set }}</div>
            <div class="card-footer">
              <span class="card-value">\${{ card.estimatedValue }}</span>
              <span style="font-size:11px;color:var(--text-muted);">
                {{ card.isAvailableForTrade ? 'Trading' : 'Not trading' }}
              </span>
            </div>
          </div>
        </a>
      </div>

      <div class="empty" *ngIf="!loading && cards.length === 0">
        <div style="font-size:32px;">📦</div>
        <p>This trainer has no cards listed yet.</p>
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  cards: PokemonCard[] = [];
  loading = false;
  username = '';
  initials = '';

  get availableCount() { return this.cards.filter(c => c.isAvailableForTrade).length; }
  get totalValue() { return this.cards.reduce((sum, c) => sum + c.estimatedValue, 0); }
  onImgError(event: Event) {
    (event.target as HTMLImageElement).src = 'https://placehold.co/200x200?text=Card';
  }

  constructor(private route: ActivatedRoute, private cardService: CardService) {}

  ngOnInit() {
    const userId = Number(this.route.snapshot.params['id']);
    this.loading = true;
    this.cardService.getUserCards(userId).subscribe({
      next: cards => {
        this.cards = cards;
        this.loading = false;
        if (cards.length > 0) {
          this.username = cards[0].owner.username;
          this.initials = this.username.substring(0, 2).toUpperCase();
        }
      },
      error: () => this.loading = false
    });
  }
}
