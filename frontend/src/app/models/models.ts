export interface PublicUser {
  id: number;
  username: string;
  avatarUrl: string;
  tradeCount: number;
  rating: number;
  createdAt: string;
}

export interface User extends PublicUser {
  email: string;
}

export interface PokemonCard {
  id: number;
  name: string;
  set: string;
  rarity: string;
  type: string;
  condition: string;
  imageUrl: string;
  estimatedValue: number;
  isAvailableForTrade: boolean;
  description: string;
  listedAt: string;
  owner: PublicUser;
}

export interface TradeOffer {
  id: number;
  sender: PublicUser;
  receiver: PublicUser;
  offeredCards: PokemonCard[];
  requestedCards: PokemonCard[];
  status: 'Pending' | 'Accepted' | 'Declined' | 'Cancelled';
  message: string;
  createdAt: string;
  respondedAt?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CardSearchParams {
  name?: string;
  set?: string;
  rarity?: string;
  type?: string;
  condition?: string;
  minValue?: number;
  maxValue?: number;
  page?: number;
  pageSize?: number;
}
