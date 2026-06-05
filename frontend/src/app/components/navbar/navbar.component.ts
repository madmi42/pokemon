import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { User } from '../../models/models';

@Component({
  selector: 'app-navbar',
  template: `
    <nav class="navbar">
      <a class="logo" routerLink="/marketplace">
        <div class="pokeball"></div>
        PokéTrade
      </a>
      <div style="display:flex;gap:4px;">
        <a routerLink="/marketplace" routerLinkActive="active">Marketplace</a>
        <a routerLink="/trades" routerLinkActive="active" *ngIf="user">My Trades</a>
        <a routerLink="/profile/{{user?.id}}" routerLinkActive="active" *ngIf="user">Profile</a>
      </div>
      <div>
        <div *ngIf="user" class="user-chip" (click)="logout()">
          <div class="avatar">{{ user.username.substring(0,2).toUpperCase() }}</div>
          <span>{{ user.username }}</span>
          <span style="opacity:0.5;font-size:11px;">(logout)</span>
        </div>
        <div *ngIf="!user" style="display:flex;gap:6px;">
          <a routerLink="/login" style="color:rgba(255,255,255,0.7);text-decoration:none;padding:6px 14px;border-radius:8px;font-size:14px;">Login</a>
          <a routerLink="/register" style="background:var(--red);color:white;text-decoration:none;padding:6px 14px;border-radius:8px;font-size:14px;">Register</a>
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  user: User | null = null;
  constructor(private auth: AuthService, private router: Router) {
    this.auth.user$.subscribe(u => this.user = u);
  }
  logout() { this.auth.logout(); this.router.navigate(['/marketplace']); }
}
