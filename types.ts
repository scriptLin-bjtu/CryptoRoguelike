export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export type Language = 'en' | 'zh';

export interface MarketCoin {
  id: string;
  name: string;
  symbol: string;
  price: number;
  history: { day: number; price: number }[];
  volatility: number; // 0.01 to 0.2
  trend: number; // -1 to 1
  cyclePhase: number; // 0 to 2PI, creates wave patterns
  description: string;
  color: string;
}

export interface Position {
  coinId: string;
  type: 'LONG' | 'SHORT';
  entryPrice: number;
  amount: number; // Number of coins (or contracts)
  leverage: number;
  margin: number; // Cash locked in this trade
  liquidationPrice: number;
}

export interface Player {
  cash: number;
  positions: { [coinId: string]: Position }; // One active position per coin for simplicity
  maxDays: number;
  currentDay: number;
  netWorthHistory: { day: number; value: number }[];
}

export interface GameEvent {
  day: number;
  headline: string;
  effectDescription: string;
  isPositive: boolean;
  relatedCoinId?: string; // If null, affects whole market
}