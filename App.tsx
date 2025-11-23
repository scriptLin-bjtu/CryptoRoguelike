import React, { useState, useCallback } from 'react';
import { GameState, MarketCoin, Player, GameEvent, Position, Language } from './types';
import MarketChart from './components/MarketChart';
import TradingTerminal from './components/TradingTerminal';
import EventLog from './components/EventLog';
import { generateMarketEvent, generateCoinFlavors } from './services/geminiService';
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { LayoutGrid, TrendingUp, Coins, Globe } from 'lucide-react';

// Constants
const INITIAL_CASH = 2000;
const MAX_DAYS = 45;
const VICTORY_AMOUNT = 20000; // 10x
const COIN_COUNT = 3;

const TRANSLATIONS = {
  en: {
    title: "CRYPTO ROGUE",
    subtitle: "LEVERAGE. LIQUIDATION. LAMBO.",
    startCapital: "Starting Capital",
    targetGoal: "Target Goal",
    timeLimit: "Time Limit",
    warning: "WARNING:",
    warningText: "This simulation includes leverage trading. 99% of traders lose money. Can you be the 1%?",
    enterBtn: "ENTER THE MARKET",
    minting: "MINTING GENESIS BLOCK...",
    gameOver: "BANKRUPT",
    victory: "WHALE STATUS",
    lostAll: "You lost it all.",
    madeIt: "You made it all.",
    finalNetWorth: "Final Net Worth",
    playAgain: "PLAY AGAIN",
    cashBalance: "Cash Balance",
    totalNetWorth: "Total Net Worth",
    marketOpen: "Markets Open",
    welcome: "Welcome to the casino.",
    liqAlert: "LIQUIDATION ALERT",
    liqMsg: (lev: number, type: string, symbol: string) => `Your ${lev}x ${type} on ${symbol} was wiped out.`,
    days: "Days"
  },
  zh: {
    title: "加密肉鸽",
    subtitle: "杠杆. 爆仓. 嫩模.",
    startCapital: "初始资金",
    targetGoal: "目标金额",
    timeLimit: "时间限制",
    warning: "警告:",
    warningText: "本模拟包含杠杆交易。99% 的交易员都会亏钱。你能成为那 1% 吗？",
    enterBtn: "进入市场",
    minting: "正在生成创世区块...",
    gameOver: "破产清算",
    victory: "巨鲸诞生",
    lostAll: "你输光了底裤。",
    madeIt: "你已经财富自由。",
    finalNetWorth: "最终净资产",
    playAgain: "再来一局",
    cashBalance: "现金余额",
    totalNetWorth: "总净资产",
    marketOpen: "市场开盘",
    welcome: "欢迎来到赌场。",
    liqAlert: "爆仓警报",
    liqMsg: (lev: number, type: string, symbol: string) => `你在 ${symbol} 上的 ${lev}倍 ${type === 'LONG' ? '做多' : '做空'} 仓位已归零。`,
    days: "天"
  }
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [language, setLanguage] = useState<Language>('zh');
  const [isProcessing, setIsProcessing] = useState(false);

  const [player, setPlayer] = useState<Player>({
    cash: INITIAL_CASH,
    positions: {},
    maxDays: MAX_DAYS,
    currentDay: 1,
    netWorthHistory: [{ day: 1, value: INITIAL_CASH }]
  });

  // Market State
  const [marketCoins, setMarketCoins] = useState<MarketCoin[]>([]);
  const [activeCoinId, setActiveCoinId] = useState<string>("");
  const [events, setEvents] = useState<GameEvent[]>([]);

  const t = TRANSLATIONS[language];

  // Helper to calculate total net worth (Cash + Unrealized PnL of all positions)
  const calculateNetWorth = (p: Player, coins: MarketCoin[]) => {
    let unrealizedPnL = 0;
    Object.values(p.positions).forEach(pos => {
        const coin = coins.find(c => c.id === pos.coinId);
        if (coin) {
            const diff = coin.price - pos.entryPrice;
            const profit = pos.type === 'LONG' ? diff * pos.amount : -diff * pos.amount;
            unrealizedPnL += pos.margin + profit; // Margin is returned + profit/loss
        }
    });
    return p.cash + unrealizedPnL;
  };

  const initGame = useCallback(async () => {
    setIsProcessing(true);
    const flavors = await generateCoinFlavors(COIN_COUNT, language);
    
    const colors = ['#38bdf8', '#a78bfa', '#facc15']; // sky, violet, yellow
    const volatilities = [0.04, 0.08, 0.15]; // Low, Med, High risk

    const newCoins: MarketCoin[] = flavors.map((f, idx) => ({
        id: `coin_${idx}`,
        name: f.name,
        symbol: f.symbol,
        price: 100 + Math.random() * 400,
        history: [],
        volatility: volatilities[idx],
        trend: (Math.random() - 0.5) * 0.5,
        cyclePhase: Math.random() * Math.PI * 2, // Random start point in sine wave
        description: f.description,
        color: colors[idx]
    }));

    // Initial History
    newCoins.forEach(c => {
        c.history.push({ day: 1, price: c.price });
    });

    setMarketCoins(newCoins);
    setActiveCoinId(newCoins[0].id);
    
    setPlayer({
        cash: INITIAL_CASH,
        positions: {},
        maxDays: MAX_DAYS,
        currentDay: 1,
        netWorthHistory: [{ day: 1, value: INITIAL_CASH }]
    });

    setEvents([{
        day: 1,
        headline: t.marketOpen,
        effectDescription: t.welcome,
        isPositive: true
    }]);

    setGameState(GameState.PLAYING);
    setIsProcessing(false);
  }, [language, t]);

  // Core Game Loop
  const handleNextTurn = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    const nextDay = player.currentDay + 1;
    const newEvents: GameEvent[] = [];

    // 1. Generate Market-wide or Coin-specific Event
    const eventRoll = Math.random();
    let globalSentiment = 0;
    let targetCoinId: string | null = null;

    if (eventRoll < 0.35) { // 35% chance of event
        // Pick a random coin for the event
        const targetCoin = marketCoins[Math.floor(Math.random() * marketCoins.length)];
        targetCoinId = targetCoin.id;
        const aiEvent = await generateMarketEvent(nextDay, targetCoin.name, targetCoin.trend, language);
        
        newEvents.push({
            day: nextDay,
            headline: aiEvent.headline,
            effectDescription: aiEvent.description,
            isPositive: aiEvent.sentimentScore >= 0,
            relatedCoinId: targetCoin.id
        });
        globalSentiment = aiEvent.sentimentScore;
    }

    // 2. Update Prices for ALL coins
    const updatedCoins = marketCoins.map(coin => {
        // Cycle Logic: Sine wave to ensure ups and downs
        const cycleSpeed = 0.15 + (Math.random() * 0.1); 
        const newPhase = coin.cyclePhase + cycleSpeed;
        const cycleImpact = Math.sin(newPhase) * coin.volatility; // Cyclical pressure
        
        // Trend Logic: Momentum
        // If event targeted this coin, apply massive sentiment impact
        const sentiment = (targetCoinId === coin.id) ? globalSentiment : 0;
        
        // Mean Reversion: If price is too low compared to history, push up slightly
        const avgPrice = coin.history.length > 5 ? coin.history.reduce((a,b)=>a+b.price,0)/coin.history.length : coin.price;
        const reversion = (avgPrice - coin.price) * 0.02; 

        const noise = (Math.random() - 0.5) * 2 * coin.volatility;
        
        let percentChange = cycleImpact + (coin.trend * 0.1) + sentiment + reversion + noise;
        
        // Cap extreme moves unless it's a crypto crash event
        percentChange = Math.max(-0.3, Math.min(0.5, percentChange));

        let newPrice = coin.price * (1 + percentChange);
        if (newPrice < 1) newPrice = 1; // Floor

        // Update Trend
        let newTrend = coin.trend * 0.9 + percentChange + sentiment;
        newTrend = Math.max(-1, Math.min(1, newTrend));

        return {
            ...coin,
            price: newPrice,
            trend: newTrend,
            cyclePhase: newPhase,
            history: [...coin.history, { day: nextDay, price: newPrice }]
        };
    });

    setMarketCoins(updatedCoins);

    // 3. Check Liquidations & Update Positions
    const updatedPositions = { ...player.positions };
    let updatedCash = player.cash;
    
    Object.keys(updatedPositions).forEach(cId => {
        const pos = updatedPositions[cId];
        const currentCoin = updatedCoins.find(c => c.id === cId);
        if (!currentCoin) return;

        // Check Liq
        const isLiq = pos.type === 'LONG' 
            ? currentCoin.price <= pos.liquidationPrice
            : currentCoin.price >= pos.liquidationPrice;

        if (isLiq) {
            delete updatedPositions[cId];
            newEvents.push({
                day: nextDay,
                headline: t.liqAlert,
                effectDescription: t.liqMsg(pos.leverage, pos.type, currentCoin.symbol),
                isPositive: false,
                relatedCoinId: cId
            });
        }
    });

    // 4. Calculate final player stats
    const tempPlayer = { ...player, cash: updatedCash, positions: updatedPositions };
    const currentNetWorth = calculateNetWorth(tempPlayer, updatedCoins);
    
    setPlayer(prev => ({
        ...prev,
        cash: updatedCash,
        positions: updatedPositions,
        currentDay: nextDay,
        netWorthHistory: [...prev.netWorthHistory, { day: nextDay, value: currentNetWorth }]
    }));

    if (newEvents.length > 0) {
        setEvents(prev => [...prev, ...newEvents]);
    }

    // 5. Win/Loss
    if (currentNetWorth < 100 && Object.keys(updatedPositions).length === 0) {
        setGameState(GameState.GAME_OVER);
    } else if (player.currentDay >= MAX_DAYS) {
        if (currentNetWorth >= VICTORY_AMOUNT) setGameState(GameState.VICTORY);
        else setGameState(GameState.GAME_OVER);
    }

    setIsProcessing(false);
  };

  const handleOpenPosition = (type: 'LONG' | 'SHORT', margin: number, leverage: number) => {
    const coin = marketCoins.find(c => c.id === activeCoinId);
    if (!coin || player.cash < margin) return;

    const fee = (margin * leverage) * 0.01; // 1% fee on total position size
    const actualMargin = margin - fee;
    
    if (actualMargin <= 0) return;

    const totalSizeUSD = actualMargin * leverage;
    const amount = totalSizeUSD / coin.price;

    const liquidationPrice = type === 'LONG'
        ? coin.price - (actualMargin / amount)
        : coin.price + (actualMargin / amount);

    const newPos: Position = {
        coinId: coin.id,
        type,
        entryPrice: coin.price,
        amount,
        leverage,
        margin: actualMargin,
        liquidationPrice
    };

    setPlayer(prev => ({
        ...prev,
        cash: prev.cash - margin, // Deduct full margin including fee
        positions: {
            ...prev.positions,
            [coin.id]: newPos // Overwrite existing for MVP simplicity
        }
    }));
  };

  const handleClosePosition = () => {
    const pos = player.positions[activeCoinId];
    const coin = marketCoins.find(c => c.id === activeCoinId);
    if (!pos || !coin) return;

    // PnL Calc
    const priceDiff = coin.price - pos.entryPrice;
    const rawPnl = pos.type === 'LONG' 
        ? priceDiff * pos.amount 
        : -priceDiff * pos.amount;
    
    const returnAmount = pos.margin + rawPnl;

    setPlayer(prev => {
        const newPos = { ...prev.positions };
        delete newPos[activeCoinId];
        return {
            ...prev,
            cash: prev.cash + returnAmount,
            positions: newPos
        };
    });
  };

  const toggleLanguage = () => {
      setLanguage(prev => prev === 'en' ? 'zh' : 'en');
  };

  // --- RENDERERS ---

  const activeCoin = marketCoins.find(c => c.id === activeCoinId);
  
  if (gameState === GameState.START) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
        <div className="absolute top-4 right-4 z-50">
            <button onClick={toggleLanguage} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-full border border-slate-600 transition-all">
                <Globe size={16} /> {language === 'en' ? 'English' : '中文'}
            </button>
        </div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="max-w-2xl w-full bg-slate-900/80 backdrop-blur-md border border-indigo-500/30 p-10 rounded-2xl shadow-2xl text-center relative z-10">
            <div className="flex justify-center mb-6">
                <Coins size={64} className="text-indigo-500 animate-bounce" />
            </div>
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-4 drop-shadow-lg">
                {t.title}
            </h1>
            <h2 className="text-2xl font-mono text-slate-300 mb-8">{t.subtitle}</h2>
            
            <div className="grid grid-cols-3 gap-4 text-left text-sm font-mono mb-8 bg-black/40 p-6 rounded-xl border border-slate-700">
                <div className="space-y-2">
                    <div className="text-slate-500 uppercase font-bold">{t.startCapital}</div>
                    <div className="text-green-400 text-xl">${INITIAL_CASH}</div>
                </div>
                <div className="space-y-2">
                    <div className="text-slate-500 uppercase font-bold">{t.targetGoal}</div>
                    <div className="text-yellow-400 text-xl">${VICTORY_AMOUNT}</div>
                </div>
                <div className="space-y-2">
                    <div className="text-slate-500 uppercase font-bold">{t.timeLimit}</div>
                    <div className="text-red-400 text-xl">{MAX_DAYS} {t.days}</div>
                </div>
                <div className="col-span-3 mt-4 pt-4 border-t border-slate-700 text-slate-400">
                    <p>⚠️ <span className="text-white font-bold">{t.warning}</span> {t.warningText}</p>
                </div>
            </div>

            <button 
                onClick={initGame}
                disabled={isProcessing}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-5 rounded-xl text-xl tracking-widest shadow-lg transform hover:scale-105 transition-all"
            >
                {isProcessing ? t.minting : t.enterBtn}
            </button>
        </div>
      </div>
    );
  }

  if (gameState === GameState.GAME_OVER || gameState === GameState.VICTORY) {
      const isWin = gameState === GameState.VICTORY;
      const finalValue = player.netWorthHistory[player.netWorthHistory.length-1].value;
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white font-mono">
            <div className={`text-7xl font-black mb-4 ${isWin ? 'text-green-500' : 'text-red-600'}`}>
                {isWin ? t.victory : t.gameOver}
            </div>
            <p className="text-2xl mb-8 text-slate-400">{isWin ? t.madeIt : t.lostAll}</p>
            
            <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 w-full max-w-3xl h-80 mb-8">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={player.netWorthHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="day" />
                        <YAxis domain={['auto', 'auto']} />
                        <Tooltip contentStyle={{backgroundColor: '#1e293b', border: 'none'}} formatter={(val: number) => `$${val.toFixed(0)}`} />
                        <Line type="monotone" dataKey="value" stroke={isWin ? '#4ade80' : '#f87171'} strokeWidth={3} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            
            <div className="text-xl mb-8">{t.finalNetWorth}: <span className="font-bold text-yellow-400">${finalValue.toFixed(2)}</span></div>
            
            <button onClick={() => setGameState(GameState.START)} className="bg-slate-100 text-slate-900 px-8 py-3 rounded font-bold hover:bg-white">{t.playAgain}</button>
        </div>
      );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-200 p-2 md:p-4 font-mono flex flex-col gap-4 overflow-hidden">
      {/* Top Bar */}
      <header className="flex items-center justify-between bg-slate-900/50 p-3 rounded-lg border border-slate-800 backdrop-blur-sm">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded flex items-center justify-center font-bold text-xl">CR</div>
            <div>
                <h1 className="font-bold leading-none text-slate-200">CRYPTO ROGUE</h1>
                <div className="text-[10px] text-slate-500">{t.days.toUpperCase()} {player.currentDay} / {player.maxDays}</div>
            </div>
        </div>
        
        <div className="flex gap-6 items-center">
            <div className="text-right hidden md:block">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">{t.cashBalance}</div>
                <div className="text-xl font-bold text-white">${player.cash.toFixed(2)}</div>
            </div>
            <div className="text-right">
                <div className="text-[10px] text-slate-500 uppercase tracking-wider">{t.totalNetWorth}</div>
                <div className={`text-xl font-bold ${calculateNetWorth(player, marketCoins) >= INITIAL_CASH ? 'text-green-400' : 'text-red-400'}`}>
                    ${calculateNetWorth(player, marketCoins).toFixed(2)}
                </div>
            </div>
             <button onClick={toggleLanguage} className="ml-2 p-2 rounded hover:bg-slate-800 transition-colors">
                <Globe size={20} className="text-slate-400 hover:text-white" />
            </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-100px)]">
        
        {/* Sidebar Coin Selector */}
        <div className="lg:w-64 flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible shrink-0">
            {marketCoins.map(coin => {
                const pos = player.positions[coin.id];
                const isSelected = activeCoinId === coin.id;
                return (
                    <button 
                        key={coin.id}
                        onClick={() => setActiveCoinId(coin.id)}
                        className={`flex flex-col p-3 rounded-lg border transition-all min-w-[140px] text-left relative overflow-hidden ${
                            isSelected 
                                ? 'bg-slate-800 border-indigo-500 shadow-lg shadow-indigo-500/10' 
                                : 'bg-slate-900 border-slate-800 hover:bg-slate-800'
                        }`}
                    >
                        <div className="flex justify-between items-start w-full mb-1">
                            <span className="font-bold text-sm" style={{color: coin.color}}>{coin.symbol}</span>
                            <span className={`text-xs ${coin.trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                {coin.trend >= 0 ? '▲' : '▼'}
                            </span>
                        </div>
                        <div className="text-lg font-mono font-bold text-white mb-1">${coin.price.toFixed(2)}</div>
                        
                        {pos && (
                            <div className={`text-[10px] px-2 py-1 rounded inline-block w-fit font-bold ${pos.type === 'LONG' ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                                {pos.leverage}x {pos.type === 'LONG' ? (language === 'zh' ? '多' : 'L') : (language === 'zh' ? '空' : 'S')}
                            </div>
                        )}
                        {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"></div>}
                    </button>
                );
            })}
        </div>

        {/* Center Panel: Chart & News */}
        <div className="flex-grow flex flex-col gap-4 min-w-0">
             {activeCoin && <MarketChart coin={activeCoin} language={language} />}
             <div className="flex-grow min-h-0">
                <EventLog events={events} language={language} />
             </div>
        </div>

        {/* Right Panel: Trading Terminal */}
        <div className="lg:w-80 shrink-0">
            {activeCoin && (
                <TradingTerminal 
                    coin={activeCoin}
                    player={player}
                    onTrade={handleOpenPosition}
                    onClosePosition={handleClosePosition}
                    onNextTurn={handleNextTurn}
                    isProcessing={isProcessing}
                    language={language}
                />
            )}
        </div>

      </div>
    </div>
  );
};

export default App;