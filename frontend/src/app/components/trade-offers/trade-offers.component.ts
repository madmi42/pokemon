import { Component, OnInit } from '@angular/core';
import { TradeService } from '../../services/trade.service';
import { AuthService } from '../../services/auth.service';
import { TradeOffer } from '../../models/models';

@Component({
  selector: 'app-trade-offers',
  template: `
    <div class="page">
      <h1 class="page-title">My Trades</h1>

      <div style="display:flex;gap:6px;margin-bottom:20px;">
        <button class="btn" [class.btn-primary]="filter==='all'" [class.btn-outline]="filter!='all'" (click)="filter='all'">All</button>
        <button class="btn" [class.btn-primary]="filter==='incoming'" [class.btn-outline]="filter!='incoming'" (click)="filter='incoming'">Incoming</button>
        <button class="btn" [class.btn-primary]="filter==='outgoing'" [class.btn-outline]="filter!='outgoing'" (click)="filter='outgoing'">Outgoing</button>
      </div>

      <div *ngIf="loading" class="loading">Loading trades...</div>

      <div *ngIf="!loading">
        <div class="trade-card" *ngFor="let trade of filteredTrades">
          <div class="trade-header">
            <div>
              <div class="trade-parties">{{ trade.sender.username }} → {{ trade.receiver.username }}</div>
              <div class="trade-date">{{ trade.createdAt | date:'medium' }}</div>
            </div>
            <span class="status-badge" [class]="'status-' + trade.status.toLowerCase()">{{ trade.status }}</span>
          </div>

          <div class="trade-cards-row">
            <div>
              <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px;">OFFERING</div>
              <div class="trade-card-chips">
                <span class="chip" *ngFor="let c of trade.offeredCards">{{ c.name }}</span>
              </div>
            </div>
            <div style="font-size:20px;color:var(--text-muted);">⇄</div>
            <div>
              <div style="font-size:11px;color:var(--text-muted);margin-bottom:4px;">FOR</div>
              <div class="trade-card-chips">
                <span class="chip" *ngFor="let c of trade.requestedCards">{{ c.name }}</span>
              </div>
            </div>
          </div>

          <p class="trade-msg" *ngIf="trade.message">"{{ trade.message }}"</p>

          <div class="trade-actions" *ngIf="trade.status === 'Pending'">
            <ng-container *ngIf="isIncoming(trade)">
              <button class="btn btn-success" (click)="respond(trade.id, true)">Accept</button>
              <button class="btn btn-danger" (click)="respond(trade.id, false)">Decline</button>
            </ng-container>
            <ng-container *ngIf="isOutgoing(trade)">
              <button class="btn btn-outline" (click)="cancel(trade.id)">Cancel Offer</button>
            </ng-container>
          </div>
        </div>

        <div class="empty" *ngIf="filteredTrades.length === 0">
          <div style="font-size:32px;">🤝</div>
          <p>No trades here yet. Head to the marketplace to find cards!</p>
        </div>
      </div>
    </div>
  `
})
export class TradeOffersComponent implements OnInit {
  trades: TradeOffer[] = [];
  loading = false;
  filter: 'all' | 'incoming' | 'outgoing' = 'all';

  get userId() { return this.auth.currentUser?.id; }

  get filteredTrades() {
    switch (this.filter) {
      case 'incoming': return this.trades.filter(t => t.receiver.id === this.userId);
      case 'outgoing': return this.trades.filter(t => t.sender.id === this.userId);
      default: return this.trades;
    }
  }

  constructor(private tradeService: TradeService, public auth: AuthService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.tradeService.getMyTrades().subscribe({
      next: trades => { this.trades = trades; this.loading = false; },
      error: () => this.loading = false
    });
  }

  isIncoming(t: TradeOffer) { return t.receiver.id === this.userId; }
  isOutgoing(t: TradeOffer) { return t.sender.id === this.userId; }

  respond(id: number, accept: boolean) {
    this.tradeService.respondToOffer(id, accept).subscribe(() => this.load());
  }

  cancel(id: number) {
    this.tradeService.cancelOffer(id).subscribe(() => this.load());
  }
}
