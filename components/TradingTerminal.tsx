import React, { useState } from 'react';
import { MarketCoin, Player, Language } from '../types';
import { TrendingUp, TrendingDown, DollarSign, Skull, Wallet, Zap } from 'lucide-react';

interface TradingTerminalProps {
  coin: MarketCoin;
  player: Player;
  onTrade: (type: 'LONG' | 'SHORT', marginAmount: number, leverage: number) => void;
  onClosePosition: () => void;
  onNextTurn: () => void;
  isProcessing: boolean;
  language: Language;
}

const TradingTerminal: React.FC<TradingTerminalProps> = ({ coin, player, onTrade, onClosePosition, onNextTurn, isProcessing, language }) => {
  const [marginInput, setMarginInput] = useState<string>('');
  const [leverage, setLeverage] = useState<number>(1);
  const [tradeType, setTradeType] = useState<'LONG' | 'SHORT'>('LONG');
  
  const currentPosition = player.positions[coin.id];
  
  // Calculate potential position details
  const margin = parseFloat(marginInput) || 0;
  const totalSize = margin * leverage;
  const entryFee = totalSize * 0.01; // 1% fee
  const actualMargin = margin; 
  
  // Liquidation estimate
  const estLiqPrice = tradeType === 'LONG' 
    ? coin.price * (1 - (0.9 / leverage)) 
    : coin.price * (1 + (0.9 / leverage));

  const handleQuickSet = (percent: number) => {
    setMarginInput(Math.floor(player.cash * percent).toString());
  };

  // Calculate PNL for existing position
  let pnl = 0;
  let pnlPercent = 0;
  if (currentPosition) {
    const priceDiff = coin.price - currentPosition.entryPrice;
    const rawPnl = currentPosition.type === 'LONG' 
        ? priceDiff * currentPosition.amount 
        : -priceDiff * currentPosition.amount; 
    
    pnl = rawPnl;
    pnlPercent = (pnl / currentPosition.margin) * 100;
  }

  // Text Dictionary
  const t = {
    title: language === 'zh' ? '合约终端' : 'FUTURES TERMINAL',
    available: language === 'zh' ? '可用资金' : 'AVAILABLE MARGIN',
    long: language === 'zh' ? '做多' : 'LONG',
    short: language === 'zh' ? '做空' : 'SHORT',
    entry: language === 'zh' ? '开仓价' : 'Entry',
    unrealizedPnl: language === 'zh' ? '未实现盈亏' : 'UNREALIZED PNL',
    liqPrice: language === 'zh' ? '爆仓价' : 'LIQ PRICE',
    closePos: language === 'zh' ? '平仓' : 'CLOSE POSITION',
    leverage: language === 'zh' ? '杠杆倍数' : 'LEVERAGE',
    margin: language === 'zh' ? '保证金 (USD)' : 'MARGIN (USD)',
    posSize: language === 'zh' ? '仓位大小' : 'Position Size',
    fee: language === 'zh' ? '手续费 (1%)' : 'Entry Fee (1%)',
    estLiq: language === 'zh' ? '预估爆仓' : 'Est. Liquidation',
    openLong: language === 'zh' ? '开多 (看涨)' : 'OPEN LONG',
    openShort: language === 'zh' ? '开空 (看跌)' : 'OPEN SHORT',
    sleeping: language === 'zh' ? '休眠中...' : 'SLEEPING...',
    nextDay: language === 'zh' ? '下一天 >>' : 'NEXT DAY >>',
  };

  return (
    <div className="bg-slate-900 rounded-lg border border-slate-700 p-4 flex flex-col gap-4 shadow-xl h-full">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-700 pb-3">
        <h2 className="text-lg font-bold text-sky-400 flex items-center gap-2">
          <DollarSign size={18} /> {t.title}
        </h2>
        <div className="text-right">
          <div className="text-xs text-slate-400">{t.available}</div>
          <div className="font-mono text-xl text-green-400 flex items-center justify-end gap-1">
            <Wallet size={16} /> ${player.cash.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Current Position Display */}
      {currentPosition ? (
        <div className={`p-4 rounded border ${pnl >= 0 ? 'bg-green-900/10 border-green-600' : 'bg-red-900/10 border-red-600'}`}>
            <div className="flex justify-between items-center mb-2">
                <span className={`font-bold px-2 py-0.5 rounded text-xs ${currentPosition.type === 'LONG' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                    {currentPosition.type === 'LONG' ? t.long : t.short} {currentPosition.leverage}x
                </span>
                <span className="text-xs text-slate-400">{t.entry}: ${currentPosition.entryPrice.toFixed(2)}</span>
            </div>
            
            <div className="flex justify-between items-end">
                <div>
                    <div className="text-xs text-slate-500">{t.unrealizedPnl}</div>
                    <div className={`text-2xl font-mono font-bold ${pnl >= 0 ? 'text-green-400' : 'text-red-500'}`}>
                        {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}
                    </div>
                    <div className={`text-xs ${pnlPercent >= 0 ? 'text-green-400' : 'text-red-500'}`}>
                        ({pnlPercent.toFixed(2)}%)
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xs text-orange-500 flex items-center gap-1 justify-end">
                         <Skull size={12} /> {t.liqPrice}
                    </div>
                    <div className="font-mono text-orange-400">${currentPosition.liquidationPrice.toFixed(2)}</div>
                </div>
            </div>

            <button 
                onClick={onClosePosition}
                disabled={isProcessing}
                className="mt-3 w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded text-sm font-bold transition-colors"
            >
                {t.closePos}
            </button>
        </div>
      ) : (
        <div className="flex-grow flex flex-col gap-4">
            {/* Trade Type Tabs */}
            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-lg">
                <button 
                    onClick={() => setTradeType('LONG')}
                    className={`py-2 rounded font-bold flex items-center justify-center gap-2 transition-all ${tradeType === 'LONG' ? 'bg-green-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    <TrendingUp size={16} /> {t.long}
                </button>
                <button 
                    onClick={() => setTradeType('SHORT')}
                    className={`py-2 rounded font-bold flex items-center justify-center gap-2 transition-all ${tradeType === 'SHORT' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                >
                    <TrendingDown size={16} /> {t.short}
                </button>
            </div>

            {/* Leverage Slider */}
            <div className="bg-slate-950/50 p-3 rounded border border-slate-800">
                <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-400">{t.leverage}</span>
                    <span className="font-bold text-yellow-400 flex items-center gap-1"><Zap size={12}/> {leverage}x</span>
                </div>
                <input 
                    type="range" min="1" max="10" step="1"
                    value={leverage}
                    onChange={(e) => setLeverage(parseInt(e.target.value))}
                    className="w-full accent-indigo-500 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-mono">
                    <span>1x</span><span>5x</span><span>10x</span>
                </div>
            </div>

            {/* Amount Input */}
            <div>
                <label className="text-xs text-slate-400 font-bold block mb-1">{t.margin}</label>
                <div className="flex gap-2 mb-2">
                    <input 
                        type="number" 
                        value={marginInput}
                        onChange={(e) => setMarginInput(e.target.value)}
                        className="bg-slate-950 border border-slate-600 text-white p-3 rounded flex-grow font-mono focus:outline-none focus:border-sky-500 w-full"
                        placeholder="..."
                    />
                </div>
                <div className="flex gap-2 text-xs">
                    <button onClick={() => handleQuickSet(0.25)} className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 border border-slate-700">25%</button>
                    <button onClick={() => handleQuickSet(0.5)} className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 border border-slate-700">50%</button>
                    <button onClick={() => handleQuickSet(1)} className="bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-slate-300 border border-slate-700">MAX</button>
                </div>
            </div>

            {/* Order Summary */}
            <div className="text-xs text-slate-400 space-y-1 border-t border-slate-800 pt-2">
                <div className="flex justify-between">
                    <span>{t.posSize} ({leverage}x):</span>
                    <span className="text-slate-200">${totalSize.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span>{t.fee}:</span>
                    <span className="text-slate-200">${entryFee.toFixed(2)}</span>
                </div>
                 <div className="flex justify-between">
                    <span>{t.estLiq}:</span>
                    <span className="text-orange-400">${estLiqPrice.toFixed(2)}</span>
                </div>
            </div>

            {/* Action Button */}
            <button 
                onClick={() => onTrade(tradeType, actualMargin, leverage)}
                disabled={actualMargin <= 0 || actualMargin > player.cash || isProcessing}
                className={`w-full py-4 rounded-lg font-bold text-lg shadow-lg border-b-4 active:border-b-0 active:translate-y-1 transition-all flex justify-center items-center gap-2 mt-auto
                    ${tradeType === 'LONG' 
                        ? 'bg-green-600 hover:bg-green-500 border-green-800' 
                        : 'bg-red-600 hover:bg-red-500 border-red-800'}
                    disabled:bg-slate-700 disabled:border-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed
                `}
            >
                {tradeType === 'LONG' ? t.openLong : t.openShort}
            </button>
        </div>
      )}

      <button 
        onClick={onNextTurn}
        disabled={isProcessing}
        className="mt-2 w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg font-bold border-b-4 border-indigo-800 active:border-b-0 active:translate-y-1 transition-all"
      >
        {isProcessing ? t.sleeping : t.nextDay}
      </button>
    </div>
  );
};

export default TradingTerminal;