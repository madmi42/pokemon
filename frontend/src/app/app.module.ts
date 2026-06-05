import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthInterceptor } from './interceptors/auth.interceptor';

import { NavbarComponent } from './components/navbar/navbar.component';
import { MarketplaceComponent } from './components/marketplace/marketplace.component';
import { CardDetailComponent } from './components/card-detail/card-detail.component';
import { TradeOffersComponent } from './components/trade-offers/trade-offers.component';
import { ProfileComponent } from './components/profile/profile.component';
import { LoginComponent } from './components/auth/login.component';
import { RegisterComponent } from './components/auth/register.component';

@NgModule({
  declarations: [
    AppComponent, NavbarComponent, MarketplaceComponent, CardDetailComponent,
    TradeOffersComponent, ProfileComponent, LoginComponent, RegisterComponent
  ],
  imports: [BrowserModule, FormsModule, ReactiveFormsModule, HttpClientModule, AppRoutingModule],
  providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }],
  bootstrap: [AppComponent]
})
export class AppModule {}
