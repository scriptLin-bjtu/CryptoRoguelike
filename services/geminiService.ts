import { GoogleGenAI } from "@google/genai";
import { Language } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    // console.warn("API_KEY is missing. AI features will be simulated.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateMarketEvent = async (day: number, coinName: string | null, currentTrend: number, language: Language): Promise<{ headline: string; description: string; sentimentScore: number }> => {
  const ai = getClient();
  
  // Fallback if no API key
  if (!ai) {
    const typesEn = ["Hacked", "Mooning", "Regulation", "Endorsement", "FUD"];
    const typesZh = ["被黑客攻击", "暴涨", "监管打击", "大佬喊单", "市场恐慌"];
    const types = language === 'zh' ? typesZh : typesEn;
    const type = types[Math.floor(Math.random() * types.length)];
    
    const headlineEn = coinName ? `Breaking: ${coinName} ${type}!` : `Market Alert: Global ${type}`;
    const headlineZh = coinName ? `突发: ${coinName} ${type}!` : `市场预警: 全球${type}`;
    
    return {
      headline: language === 'zh' ? headlineZh : headlineEn,
      description: language === 'zh' ? "分析师表示看不懂。" : "Analysts are panicked.",
      sentimentScore: (Math.random() - 0.5) * 0.4
    };
  }

  try {
    const context = coinName 
      ? `The coin is "${coinName}". Trend is ${currentTrend > 0 ? 'Bullish' : 'Bearish'}.` 
      : `This is a general crypto market event. Trend is ${currentTrend > 0 ? 'Bullish' : 'Bearish'}.`;

    const langInstruction = language === 'zh' 
      ? "Output strictly in SIMPLIFIED CHINESE (zh-CN)." 
      : "Output in English.";

    const prompt = `
      You are a narrator for a high-stakes crypto trading roguelike.
      It is Day ${day}. ${context}
      
      Generate a SHORT, chaotic news event. ${langInstruction}
      Return valid JSON ONLY:
      {
        "headline": "Headline (max 8 words)",
        "description": "Impact (max 15 words)",
        "sentimentScore": number between -0.4 (Crash) and 0.4 (Pump)
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("AI Generation failed:", error);
    return {
      headline: language === 'zh' ? "市场剧烈波动" : "Market Volatility Detected",
      description: language === 'zh' ? "巨鲸正在暗中操作。" : "Whales are making moves in the shadows.",
      sentimentScore: (Math.random() - 0.5) * 0.1
    };
  }
};

export const generateCoinFlavors = async (count: number, language: Language): Promise<Array<{ name: string; symbol: string; description: string }>> => {
  const ai = getClient();
  const fallbackCoins = [
    { name: "Bitcoin (Legacy)", symbol: "BTC", description: "The digital gold." },
    { name: "Ethereum (Smart)", symbol: "ETH", description: "Programmable money." },
    { name: "Doge (Meme)", symbol: "DOGE", description: "Much wow." }
  ];

  if (!ai) return fallbackCoins.slice(0, count);

  try {
    const langInstruction = language === 'zh' 
      ? "Name and Description must be in SIMPLIFIED CHINESE (zh-CN). Symbol remains English." 
      : "Output in English.";

    const prompt = `
      Generate ${count} fictional, distinct cryptocurrencies for a game.
      1. A "Blue Chip" (Safe, boring)
      2. An "Altcoin" (Tech focused)
      3. A "Meme Coin" (Volatile, silly)
      
      ${langInstruction}
      Return JSON array:
      [
        { "name": "Name", "symbol": "TICKER", "description": "Short tagline" }
      ]
    `;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return fallbackCoins.slice(0, count);
  }
};