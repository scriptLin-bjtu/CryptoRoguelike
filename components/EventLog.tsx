import React, { useEffect, useRef } from 'react';
import { GameEvent, Language } from '../types';
import { Radio, AlertTriangle, CheckCircle } from 'lucide-react';

interface EventLogProps {
  events: GameEvent[];
  language: Language;
}

const EventLog: React.FC<EventLogProps> = ({ events, language }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const t = {
    title: language === 'zh' ? '新闻动态' : 'News Feed',
    waiting: language === 'zh' ? '等待市场数据...' : 'Waiting for market data...',
    day: language === 'zh' ? '第' : 'DAY',
    daySuffix: language === 'zh' ? '天' : '',
  };

  return (
    <div className="bg-black border border-slate-700 rounded-lg p-4 h-full flex flex-col font-mono">
      <div className="flex items-center gap-2 text-green-500 mb-2 border-b border-slate-800 pb-2">
        <Radio size={16} className="animate-pulse" />
        <span className="font-bold uppercase tracking-wider">{t.title}</span>
      </div>
      
      <div ref={scrollRef} className="flex-grow overflow-y-auto space-y-3 pr-2">
        {events.length === 0 && (
            <div className="text-slate-600 text-sm italic text-center mt-10">
                {t.waiting}
            </div>
        )}
        {events.map((evt, idx) => (
          <div key={idx} className={`p-3 rounded border-l-2 ${evt.isPositive ? 'bg-green-900/20 border-green-500' : 'bg-red-900/20 border-red-500'}`}>
            <div className="flex justify-between items-start mb-1">
                <span className="text-xs font-bold text-slate-400 bg-slate-800 px-1 rounded">
                    {t.day} {evt.day} {t.daySuffix}
                </span>
                {evt.isPositive ? <CheckCircle size={14} className="text-green-500" /> : <AlertTriangle size={14} className="text-red-500" />}
            </div>
            <div className="font-bold text-sm text-slate-200">{evt.headline}</div>
            <div className="text-xs text-slate-400 mt-1">{evt.effectDescription}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventLog;