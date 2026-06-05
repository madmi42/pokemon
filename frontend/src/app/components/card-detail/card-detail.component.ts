import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CardService } from '../../services/card.service';
import { TradeService } from '../../services/trade.service';
import { AuthService } from '../../services/auth.service';
import { PokemonCard } from '../../models/models';

@Component({
  selector: 'app-card-detail',
  template: `
    <div class="page" *ngIf="card">
      <div class="card-detail">
        <div>
          <img [src]="card.imageUrl" [alt]="card.name"
               (error)="onImgError($event)" />
        </div>
        <div>
          <h1>{{ card.name }}</h1>
          <div class="card-detail-meta">
            <span class="badge" [class]="typeClass(card.type)">{{ card.type }}</span>
            <span class="badge" [class]="rarityClass(card.rarity)">{{ card.rarity }}</span>
            <span class="badge badge-common">{{ card.condition }}</span>
          </div>
          <p style="color:var(--text-muted);font-size:14px;">{{ card.set }}</p>
          <div class="card-detail-value">\${{ card.estimatedValue }}</div>
          <p style="margin:12px 0;font-size:14px;line-height:1.6;">{{ card.description }}</p>
          <div class="owner-row">
            <div class="avatar">{{ card.owner.username.substring(0,2).toUpperCase() }}</div>
            <div>
              <a [routerLink]="['/profile', card.owner.id]" style="font-weight:600;text-decoration:none;color:var(--text);">
                {{ card.owner.username }}
              </a>
              <div style="font-size:12px;color:var(--text-muted);">★ {{ card.owner.rating.toFixed(1) }} · {{ card.owner.tradeCount }} trades</div>
            </div>
          </div>
          <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap;" *ngIf="canTrade">
            <button class="btn btn-primary" (click)="initiateTradeModal()">Propose Trade</button>
            <button class="btn btn-outline" (click)="goBack()">← Back</button>
          </div>
          <div *ngIf="isOwn" style="margin-top:20px;">
            <p style="font-size:13px;color:var(--text-muted);">This is your card.</p>
            <button class="btn btn-outline" (click)="goBack()" style="margin-top:8px;">← Back</button>
          </div>
          <div *ngIf="!auth.isLoggedIn" style="margin-top:20px;">
            <a class="btn btn-primary" routerLink="/login">Login to Trade</a>
          </div>
        </div>
      </div>

      <!-- Trade modal -->
      <div *ngIf="showModal" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:200;padding:20px;">
        <div style="background:white;border-radius:16px;padding:24px;width:100%;max-width:480px;">
          <h2 style="margin-bottom:16px;font-size:18px;">Propose Trade for {{ card.name }}</h2>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">Select cards from your collection to offer:</p>
          <div *ngIf="myCards.length === 0" style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">
            You have no cards listed for trade.
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;">
            <div *ngFor="let c of myCards" (click)="toggleSelect(c.id)"
              style="padding:6px 12px;border-radius:999px;font-size:12px;cursor:pointer;border:1px solid;"
              [style.background]="selectedIds.has(c.id) ? '#CC0000' : '#f3f4f6'"
              [style.color]="selectedIds.has(c.id) ? 'white' : 'inherit'"
              [style.borderColor]="selectedIds.has(c.id) ? '#CC0000' : '#e0e0e0'">
              {{ c.name }}
            </div>
          </div>
          <div class="form-group">
            <label>Message</label>
            <textarea [(ngModel)]="tradeMsg" placeholder="Why should they accept?"></textarea>
          </div>
          <p *ngIf="tradeError" class="error-msg">{{ tradeError }}</p>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">
            <button class="btn btn-outline" (click)="showModal=false">Cancel</button>
            <button class="btn btn-primary" (click)="sendOffer()" [disabled]="sending">
              {{ sending ? 'Sending...' : 'Send Offer' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="loading" *ngIf="loading">Loading card...</div>
  `
})
export class CardDetailComponent implements OnInit {
  card: PokemonCard | null = null;
  myCards: PokemonCard[] = [];
  selectedIds = new Set<number>();
  showModal = false;
  tradeMsg = '';
  tradeError = '';
  sending = false;
  loading = false;

  get canTrade() { return this.auth.isLoggedIn && this.card && this.card.owner.id !== this.auth.currentUser?.id; }
  get isOwn() { return this.auth.isLoggedIn && this.card?.owner.id === this.auth.currentUser?.id; }

  constructor(
    private route: ActivatedRoute, private router: Router,
    private cardService: CardService, private tradeService: TradeService,
    public auth: AuthService
  ) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.params['id']);
    this.loading = true;
    this.cardService.getCard(id).subscribe({
      next: c => { this.card = c; this.loading = false; },
      error: () => { this.loading = false; this.router.navigate(['/marketplace']); }
    });
  }

  initiateTradeModal() {
    if (!this.auth.currentUser) return;
    this.cardService.getUserCards(this.auth.currentUser.id).subscribe(cards => {
      this.myCards = cards.filter(c => c.isAvailableForTrade);
      this.showModal = true;
    });
  }

  toggleSelect(id: number) {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  sendOffer() {
    if (!this.card || this.selectedIds.size === 0) {
      this.tradeError = 'Please select at least one card to offer.'; return;
    }
    this.sending = true; this.tradeError = '';
    this.tradeService.createOffer(
      this.card.owner.id, Array.from(this.selectedIds),
      [this.card.id], this.tradeMsg || 'Interested in trading!'
    ).subscribe({
      next: () => { this.showModal = false; this.sending = false; this.router.navigate(['/trades']); },
      error: () => { this.tradeError = 'Failed to send offer. Try again.'; this.sending = false; }
    });
  }

  goBack() { this.router.navigate(['/marketplace']); }

  typeClass(t: string) {
    const map: Record<string,string> = { Fire:'badge-fire', Water:'badge-water', Grass:'badge-grass', Lightning:'badge-lightning', Psychic:'badge-psychic' };
    return map[t] || 'badge-common';
  }
  rarityClass(r: string) { return r === 'Holo Rare' ? 'badge-holo' : 'badge-common'; }
  onImgError(event: Event) {
    (event.target as HTMLImageElement).src = 'https://placehold.co/280x380?text=Card';
  }
}
