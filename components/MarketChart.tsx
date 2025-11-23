import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { MarketCoin, Language } from '../types';

interface MarketChartProps {
  coin: MarketCoin;
  language: Language;
}

const MarketChart: React.FC<MarketChartProps> = ({ coin, language }) => {
  const data = coin.history;
  
  // Dynamic Y-Axis domain to make chart look good
  const minPrice = Math.min(...data.map(d => d.price)) * 0.95;
  const maxPrice = Math.max(...data.map(d => d.price)) * 1.05;

  const t = {
    trend: language === 'zh' ? '趋势' : 'Trend',
    strongBull: language === 'zh' ? '强力牛市' : 'STRONG BULL',
    strongBear: language === 'zh' ? '强力熊市' : 'STRONG BEAR',
    choppy: language === 'zh' ? '震荡' : 'CHOPPY',
    price: language === 'zh' ? '价格' : 'Price',
    day: language === 'zh' ? '天数' : 'Day'
  };

  const trendText = coin.trend > 0.2 ? t.strongBull : coin.trend < -0.2 ? t.strongBear : t.choppy;

  return (
    <div className="h-96 w-full bg-slate-900 rounded-lg border border-slate-700 p-4 shadow-inner relative overflow-hidden">
      {/* Background Scanline Effect */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-0 bg-[length:100%_4px,3px_100%]"></div>
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
            <h3 className="text-2xl font-black flex items-center gap-3" style={{color: coin.color}}>
                {coin.symbol} <span className="text-sm font-mono font-normal text-slate-400">{coin.name}</span>
            </h3>
            <p className="text-xs text-slate-500 font-mono max-w-md">{coin.description}</p>
        </div>
        <div className="text-right">
            <div className={`text-4xl font-mono font-bold tracking-tighter ${coin.trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${coin.price.toFixed(2)}
            </div>
            <div className="text-xs font-mono text-slate-500 uppercase">
                {t.trend}: {trendText}
            </div>
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height="80%" className="relative z-10">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis 
            dataKey="day" 
            stroke="#475569" 
            tick={{fontSize: 12, fontFamily: 'monospace'}}
            tickFormatter={(val) => `D${val}`}
          />
          <YAxis 
            domain={[minPrice, maxPrice]} 
            stroke="#475569" 
            tick={{fontSize: 12, fontFamily: 'monospace'}}
            tickFormatter={(val) => `$${val.toFixed(0)}`}
            width={50}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0f172a', borderColor: coin.color, color: '#f1f5f9', fontFamily: 'monospace' }}
            itemStyle={{ color: coin.color }}
            labelStyle={{ color: '#94a3b8' }}
            formatter={(value: number) => [`$${value.toFixed(2)}`, t.price]}
            labelFormatter={(label) => `${t.day} ${label}`}
          />
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke={coin.color} 
            strokeWidth={3} 
            dot={false}
            activeDot={{ r: 6, strokeWidth: 0 }}
            animationDuration={300}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MarketChart;