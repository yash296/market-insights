"use client";

import { useState, useCallback, useRef } from "react";

interface NewsItem {
    title: string;
    source: string;
    publishedAt: string;
    timeAgo: string;
    url: string;
}

interface Insight {
    sentiment: "Bullish" | "Bearish" | "Neutral";
    summary: string;
    riskFactors: string[];
    actionableInsights: string[];
}

interface MarketContext {
    symbol: string;
    price: number;
    changePercent: number;
    currency: string;
    quoteSource: string;
    news: NewsItem[];
    insight: Insight | null;
    meta: {
        generatedAt: string;
        hasPartialData: boolean;
    };
}

interface ErrorResponse {
    error: string;
    details?: string;
}

export default function Home() {
    const [symbol, setSymbol] = useState("");
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<MarketContext | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [lastRequestTime, setLastRequestTime] = useState<number>(0);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);

    const RATE_LIMIT_MS = 2000; // 2 seconds between requests

    const fetchMarketContext = useCallback(async (ticker: string) => {
        const now = Date.now();
        if (now - lastRequestTime < RATE_LIMIT_MS) {
            setError(`Please wait ${Math.ceil((RATE_LIMIT_MS - (now - lastRequestTime)) / 1000)}s before requesting again.`);
            return;
        }

        setLoading(true);
        setError(null);
        setLastRequestTime(now);

        try {
            const response = await fetch(`/api/market-context?symbol=${encodeURIComponent(ticker)}`);
            const result: MarketContext | ErrorResponse = await response.json();

            if (!response.ok) {
                const errorResult = result as ErrorResponse;
                if (errorResult.error === "symbol_required") {
                    setError("Please enter a stock symbol.");
                } else if (errorResult.error === "symbol_not_found") {
                    setError(`Couldn't find that stock. Try another ticker.`);
                } else {
                    setError("Having trouble fetching data. Please try again.");
                }
                setData(null);
                return;
            }

            setData(result as MarketContext);
            setError(null);
        } catch (err) {
            console.error("Fetch error:", err);
            setError("Having trouble fetching data. Please try again.");
            setData(null);
        } finally {
            setLoading(false);
        }
    }, [lastRequestTime]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const ticker = symbol.trim().toUpperCase();
        if (ticker) {
            fetchMarketContext(ticker);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSymbol(value);
        setError(null);

        // Clear existing debounce timer
        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        // Optional: Auto-fetch on debounce (commented out, using explicit submit instead)
        // debounceTimer.current = setTimeout(() => {
        //   if (value.trim()) {
        //     fetchMarketContext(value.trim().toUpperCase());
        //   }
        // }, 500);
    };

    const getSentimentColor = (sentiment: string) => {
        switch (sentiment) {
            case "Bullish":
                return "bg-green-100 text-green-800 border-green-300";
            case "Bearish":
                return "bg-red-100 text-red-800 border-red-300";
            default:
                return "bg-gray-100 text-gray-800 border-gray-300";
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(price);
    };

    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">
                        Market Insights Generator
                    </h1>
                    <p className="text-gray-600">
                        Get real-time stock data, news, and AI-powered market insights
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="mb-8">
                    <div className="flex gap-4">
                        <input
                            type="text"
                            value={symbol}
                            onChange={handleInputChange}
                            placeholder="Enter stock symbol (e.g., AAPL, MSFT)"
                            className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
                            disabled={loading}
                        />
                        <button
                            type="submit"
                            disabled={loading || !symbol.trim()}
                            className="px-8 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? "Loading..." : "Get Context"}
                        </button>
                    </div>
                    {error && (
                        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                            {error}
                        </div>
                    )}
                </form>

                {loading && (
                    <div className="space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
                            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
                            <div className="h-12 bg-gray-200 rounded w-1/3"></div>
                        </div>
                        <div className="bg-white rounded-lg shadow-md p-6 animate-pulse">
                            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
                            <div className="space-y-3">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="h-20 bg-gray-200 rounded"></div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {data && !loading && (
                    <div className="space-y-6">
                        {/* Price Card */}
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-2xl font-bold text-gray-900">{data.symbol}</h2>
                                <span className="text-sm text-gray-500">{data.currency}</span>
                            </div>
                            <div className="flex items-baseline gap-4">
                                <span className="text-4xl font-bold text-gray-900">
                                    {formatPrice(data.price)}
                                </span>
                                <span
                                    className={`text-xl font-semibold ${data.changePercent >= 0 ? "text-green-600" : "text-red-600"
                                        }`}
                                >
                                    {data.changePercent >= 0 ? "+" : ""}
                                    {data.changePercent.toFixed(2)}%
                                </span>
                            </div>
                        </div>

                        {/* Insight Card */}
                        {data.insight && (
                            <div className="bg-white rounded-lg shadow-md p-6">
                                <div className="flex items-center gap-3 mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">AI Market Insight</h3>
                                    <span
                                        className={`px-3 py-1 rounded-full text-sm font-medium border ${getSentimentColor(
                                            data.insight.sentiment
                                        )}`}
                                    >
                                        {data.insight.sentiment}
                                    </span>
                                </div>
                                <p className="text-gray-700 leading-relaxed">{data.insight.summary}</p>
                            </div>
                        )}

                        {data.insight && (
                            <div className="bg-white rounded-lg shadow-md p-6">
                                <div className="flex flex-col gap-3 mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Risk Factors</h3>

                                    <div className="flex flex-col gap-2">
                                        {
                                            data.insight.riskFactors.map((factor, index) => (
                                                <span key={index} className={`px-3 py-1 text-sm font-medium `}>
                                                    {index + 1}. {factor}
                                                </span>
                                            ))
                                        }
                                    </div>
                                </div>
                            </div>
                        )}


                        {data.insight && (
                            <div className="bg-white rounded-lg shadow-md p-6">
                                <div className="flex flex-col gap-3 mb-4">
                                    <h3 className="text-xl font-semibold text-gray-900">Actionable Insights</h3>

                                    <div className="flex flex-col gap-2">
                                        {
                                            data.insight.actionableInsights.map((insight, index) => (
                                                <span key={index} className={`px-3 py-1 text-sm font-medium `}>
                                                    {index + 1}. {insight}
                                                </span>
                                            ))
                                        }
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* News Card */}
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h3 className="text-xl font-semibold text-gray-900 mb-4">
                                Recent News ({data.news.length})
                            </h3>
                            {data.news.length > 0 ? (
                                <div className="space-y-4">
                                    {data.news.map((item, index) => (
                                        <a
                                            key={index}
                                            href={item.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex-1">
                                                    <h4 className="font-semibold text-gray-900 mb-1">
                                                        {item.title}
                                                    </h4>
                                                    <div className="flex items-center gap-2 text-sm text-gray-500">
                                                        <span>{item.source}</span>
                                                        <span>•</span>
                                                        <span>{item.timeAgo}</span>
                                                    </div>
                                                </div>
                                                <svg
                                                    className="w-5 h-5 text-gray-400 flex-shrink-0"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                                    />
                                                </svg>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500">No news available at this time.</p>
                            )}
                        </div>

                        {/* Meta Info */}
                        <div className="text-center text-sm text-gray-500">
                            Generated at {new Date(data.meta.generatedAt).toLocaleString()}
                            {data.meta.hasPartialData && (
                                <span className="ml-2 text-amber-600">
                                    (Some data may be incomplete)
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}

