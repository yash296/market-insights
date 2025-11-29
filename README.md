# Market Insights Generator

A Next.js application that provides real-time stock market data, news headlines, and AI-powered market insights using GPT models.

## Features

- 📈 **Real-time Stock Quotes**: Fetch live stock prices and daily changes from Alpha Vantage
- 📰 **News Headlines**: Get recent news articles related to stock tickers from Alpha Vantage NEWS_SENTIMENT API
- 🤖 **AI Market Insights**: Generate sentiment analysis and summaries using OpenAI GPT models
- ⚡ **Fast API Responses**: Optimized for sub-1.2s response times
- 🎨 **Modern UI**: Beautiful, responsive interface built with Tailwind CSS

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **APIs**:
  - Alpha Vantage (stock quotes and news)
  - OpenAI (GPT insights)

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- API keys for:
  - OpenAI (required for insights)
  - Alpha Vantage (required for stock quotes and news)

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd market-insights-generator
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
cp .env.example .env
```

Edit `.env` and add your API keys:

```env
OPENAI_API_KEY=your_openai_api_key_here
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_api_key_here
```

4. Run the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Enter a stock ticker symbol (e.g., `AAPL`, `MSFT`, `GOOGL`)
2. Click "Get Context" or press Enter
3. View the results:
   - Current stock price and percentage change
   - AI-generated market sentiment (Bullish/Bearish/Neutral) and summary
   - Recent news headlines with sources and timestamps
   - Risk factors
   - Actionable Insights

## API Endpoint

### GET `/api/market-context?symbol={SYMBOL}`

Fetches market context for a given stock symbol.

**Query Parameters:**

- `symbol` (required): Stock ticker symbol (e.g., AAPL)

**Response:**

```json
{
  "symbol": "AAPL",
  "price": 221.45,
  "changePercent": 1.21,
  "currency": "USD",
  "quoteSource": "alpha_vantage",
  "news": [
    {
      "title": "Apple stock climbs on strong iPhone demand",
      "source": "Reuters",
      "publishedAt": "2025-11-29T09:23:00Z",
      "timeAgo": "2h ago",
      "url": "https://..."
    }
  ],
  "insight": {
    "sentiment": "Bullish",
    "summary": "Apple continues to outperform the market..."
  },
  "meta": {
    "generatedAt": "2025-11-29T18:12:00Z",
    "hasPartialData": false
  }
}
```

**Error Responses:**

- `400`: Missing symbol parameter
- `404`: Symbol not found
- `502`: External API failure

## Rate Limiting

The frontend implements client-side rate limiting (2 seconds between requests) to prevent excessive API calls.

## Development

### Project Structure

```
market-insights-generator/
├── app/
│   ├── api/
│   │   └── market-context/
│   │       └── route.ts      # API route handler
│   ├── globals.css            # Global styles
│   ├── layout.tsx             # Root layout
│   └── page.tsx               # Main page component
├── .env.example               # Environment variables template
├── next.config.js             # Next.js configuration
├── package.json               # Dependencies
├── tailwind.config.js         # Tailwind CSS configuration
└── tsconfig.json              # TypeScript configuration
```

### Building for Production

```bash
npm run build
npm start
```

## Notes

- The app uses mock data when API keys are not configured (for development/testing)
- GPT-5-nano model reference: Currently using `gpt-4o-mini` as GPT-5-nano may not be available yet. Update the model name in `app/api/market-context/route.ts` when GPT-5-nano becomes available.
- News is fetched from Alpha Vantage NEWS_SENTIMENT API, which provides finance-focused news with sentiment analysis
- All external API calls are cached appropriately to reduce rate limit issues

## License

MIT
