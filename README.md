# PokéTrade Portal

A full-stack Pokémon card trading platform built with Angular 17 and .NET 8.

## Features

- Browse and search marketplace listings with filters (type, rarity, condition)
- JWT-based authentication (register / login)
- List your own Pokémon cards for trade
- Send, accept, decline and cancel trade offers
- User profiles with collection value stats
- Seeded demo data with classic Base Set cards

## Tech Stack

| Layer    | Technology               |
|----------|--------------------------|
| Frontend | Angular 17, RxJS         |
| Backend  | .NET 8, ASP.NET Core     |
| Database | EF Core (InMemory / SQL) |
| Auth     | JWT Bearer Tokens        |
| API Docs | Swagger / OpenAPI        |

## Quick Start

### Backend

```bash
cd backend/PokemonTradePortal
dotnet restore
dotnet run
# API: http://localhost:5000
# Swagger: http://localhost:5000/swagger
```

### Frontend

```bash
cd frontend
npm install
ng serve
# App: http://localhost:4200
```

## Demo Credentials

| Username    | Email               | Password |
|-------------|---------------------|----------|
| AshKetchum  | ash@pokemon.com     | password |
| MistyWater  | misty@pokemon.com   | password |
| BrockRock   | brock@pokemon.com   | password |

## API Endpoints

| Method | Endpoint                 | Auth | Description           |
|--------|--------------------------|------|-----------------------|
| POST   | /api/auth/register       | No   | Register new user     |
| POST   | /api/auth/login          | No   | Login, returns JWT    |
| GET    | /api/cards               | No   | List/search cards     |
| GET    | /api/cards/:id           | No   | Card detail           |
| GET    | /api/cards/user/:userId  | No   | User collection       |
| POST   | /api/cards               | Yes  | List a card           |
| PUT    | /api/cards/:id           | Yes  | Update a card         |
| DELETE | /api/cards/:id           | Yes  | Remove a card         |
| GET    | /api/trades              | Yes  | My trade offers       |
| POST   | /api/trades              | Yes  | Create trade offer    |
| PUT    | /api/trades/:id/respond  | Yes  | Accept or decline     |
| PUT    | /api/trades/:id/cancel   | Yes  | Cancel sent offer     |

## Switching to SQL Server

In `Program.cs`, replace:
```csharp
options.UseInMemoryDatabase("PokemonTradeDb")
```
with:
```csharp
options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))
```
Then run `dotnet ef migrations add Init` and `dotnet ef database update`.
