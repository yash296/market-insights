import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface Quote {
  price: number;
  changePercent: number;
  currency: string;
}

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

async function fetchQuote(symbol: string): Promise<Quote | null> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    console.warn("ALPHA_VANTAGE_API_KEY not set, using mock data");
    // Mock data for development
    return {
      price: 221.45,
      changePercent: 1.21,
      currency: "USD",
    };
  }

  try {
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${apiKey}`;
    const response = await fetch(url, { next: { revalidate: 60 } });
    const data = await response.json();

    if (data["Error Message"] || data["Note"]) {
      console.error(
        "Alpha Vantage error:",
        data["Error Message"] || data["Note"]
      );
      return null;
    }

    const timeSeries = data["Time Series (Daily)"];
    if (!timeSeries) {
      return null;
    }

    const dates = Object.keys(timeSeries).sort().reverse();
    if (dates.length < 2) {
      return null;
    }

    const latest = timeSeries[dates[0]];
    const previous = timeSeries[dates[1]];

    const price = parseFloat(latest["4. close"]);
    const previousPrice = parseFloat(previous["4. close"]);
    const changePercent = ((price - previousPrice) / previousPrice) * 100;

    return {
      price,
      changePercent: parseFloat(changePercent.toFixed(2)),
      currency: "USD",
    };
  } catch (error) {
    console.error("Error fetching quote:", error);
    return null;
  }
}

async function fetchNews(symbol: string): Promise<NewsItem[]> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

  if (!apiKey) {
    console.warn("ALPHA_VANTAGE_API_KEY not set, using mock news data");
    // Return mock data if no API key is configured
    return [
      {
        title: `${symbol} stock climbs on strong demand`,
        source: "Financial News",
        publishedAt: new Date().toISOString(),
        timeAgo: "2h ago",
        url: "#",
      },
    ];
  }

  try {
    const url = `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&tickers=${symbol}&apikey=${apiKey}`;
    const response = await fetch(url, { next: { revalidate: 300 } });
    const data = await response.json();

    if (data["Error Message"] || data["Note"]) {
      console.error(
        "Alpha Vantage news error:",
        data["Error Message"] || data["Note"]
      );
      return [];
    }

    if (data.feed && Array.isArray(data.feed) && data.feed.length > 0) {
      return data.feed.slice(0, 10).map((item: any) => {
        // Parse time_published format: "20251129T160642" (YYYYMMDDTHHMMSS)
        let publishedAt: Date;
        if (item.time_published) {
          const timeStr = item.time_published;
          const year = parseInt(timeStr.substring(0, 4));
          const month = parseInt(timeStr.substring(4, 6)) - 1; // Month is 0-indexed
          const day = parseInt(timeStr.substring(6, 8));
          const hour = parseInt(timeStr.substring(9, 11));
          const minute = parseInt(timeStr.substring(11, 13));
          const second = parseInt(timeStr.substring(13, 15) || "0");
          publishedAt = new Date(year, month, day, hour, minute, second);
        } else {
          publishedAt = new Date();
        }

        const now = new Date();
        const diffMs = now.getTime() - publishedAt.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffHours / 24);

        let timeAgo = "";
        if (diffDays > 0) {
          timeAgo = `${diffDays}d ago`;
        } else if (diffHours > 0) {
          timeAgo = `${diffHours}h ago`;
        } else {
          const diffMins = Math.floor(diffMs / (1000 * 60));
          timeAgo = diffMins > 0 ? `${diffMins}m ago` : "Just now";
        }

        return {
          title: item.title || "No title",
          source: item.source || "Unknown",
          publishedAt: publishedAt.toISOString(),
          timeAgo,
          url: item.url || "#",
        };
      });
    }

    return [];
  } catch (error) {
    console.error("Error fetching news from Alpha Vantage:", error);
    return [];
  }
}

async function generateInsight(params: {
  symbol: string;
  quote: Quote;
  news: NewsItem[];
}): Promise<Insight | null> {
  if (!process.env.OPENAI_API_KEY) {
    console.warn("OPENAI_API_KEY not set, using mock insight");
    return {
      sentiment: "Neutral",
      summary: `${params.symbol} is trading at $${params.quote.price} with a ${
        params.quote.changePercent > 0 ? "positive" : "negative"
      } change of ${params.quote.changePercent}%.`,
      riskFactors: [],
      actionableInsights: [],
    };
  }

  try {
    const titles = params.news
      .slice(0, 5)
      .map((n) => n.title)
      .join("\n- ");
    const prompt = `Summarize the current market sentiment for ${params.symbol}.

Price: $${params.quote.price} ${params.quote.currency}
Change: ${params.quote.changePercent > 0 ? "+" : ""}${
      params.quote.changePercent
    }%

Top headlines:
${titles ? `- ${titles}` : "- No major headlines."}

Return JSON with fields:
- sentiment: "Bullish" | "Bearish" | "Neutral"
- summary: short, 1–2 sentences.
- riskFactors: array of 2–4 short strings highlighting key risks or uncertainties (e.g. valuation, macro headwinds, regulation, earnings volatility)
- actionableInsights: array of 2–4 short, high-level informational suggestions (e.g. "Monitor upcoming earnings call", "Compare recent revenue growth to sector peers").
Do NOT give personalized financial advice or make explicit buy/sell/hold recommendations.
  `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Using available model, adjust to gpt-5-nano when available
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 200,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return null;
    }

    const parsed = JSON.parse(content);
    return {
      sentiment: parsed.sentiment || "Neutral",
      summary: parsed.summary || "",
      riskFactors: parsed.riskFactors || [],
      actionableInsights: parsed.actionableInsights || [],
    };
  } catch (error) {
    console.error("Error generating insight:", error);
    return null;
  }
}

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase().trim();

  if (!symbol) {
    return NextResponse.json({ error: "symbol_required" }, { status: 400 });
  }

  try {
    // Fetch quote & news in parallel
    const [quote, news] = await Promise.all([
      fetchQuote(symbol),
      fetchNews(symbol),
    ]);

    if (!quote) {
      return NextResponse.json({ error: "symbol_not_found" }, { status: 404 });
    }

    // Generate insight via GPT (best effort)
    let insight: Insight | null = null;
    try {
      insight = await generateInsight({ symbol, quote, news });
    } catch (e) {
      console.error("Insight generation failed", e);
    }

    return NextResponse.json({
      symbol,
      price: quote.price,
      changePercent: quote.changePercent,
      currency: quote.currency,
      quoteSource: "alpha_vantage",
      news,
      insight,
      meta: {
        generatedAt: new Date().toISOString(),
        hasPartialData: !news?.length || !insight,
      },
    });
  } catch (err) {
    console.error("Market context error:", err);
    return NextResponse.json(
      { error: "upstream_unavailable", details: "internal_error" },
      { status: 502 }
    );
  }
}
