# AI News Agent

An automated news ingestion, fact-checking, and AI-powered journalism system built with Next.js, Supabase, and OpenAI.

## Features

### 1. Ingestion & Monitoring
- Multi-source RSS feed aggregation (Google News, NYT, BBC, Guardian, Reddit)
- Smart deduplication using URL and 90% headline similarity checks
- Full-text extraction from article URLs using web scraping

### 2. Cognitive Processing
- Fact-checking loop using Serper API (Google Search)
- AI-powered writing engine using GPT-4 with Inverted Pyramid style guide
- Automated flagging of articles with contradicted claims
- Sentiment analysis

### 3. Storage & API
- Supabase PostgreSQL database for article storage
- REST APIs for article retrieval and webhook ingestion
- Real-time updates with SWR

## Setup

### 1. Database Setup (Supabase)

Create a Supabase project and run this SQL:

```sql
CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_url TEXT UNIQUE NOT NULL,
  headline TEXT NOT NULL,
  full_text TEXT NOT NULL,
  summary TEXT NOT NULL,
  author TEXT,
  published_at TIMESTAMP NOT NULL,
  source_name TEXT NOT NULL,
  fact_check_status TEXT CHECK (fact_check_status IN ('pending', 'verified', 'flagged')) NOT NULL,
  fact_check_notes TEXT,
  processed_at TIMESTAMP NOT NULL,
  similarity_hash TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_articles_processed_at ON articles(processed_at DESC);
CREATE INDEX idx_articles_fact_check_status ON articles(fact_check_status);
CREATE INDEX idx_articles_source_url ON articles(source_url);
```

### 2. Environment Variables

Create a `.env.local` file:

```
OPENAI_API_KEY=your_openai_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SERPER_API_KEY=your_serper_api_key
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

## API Endpoints

### POST /api/process
Triggers news feed processing. Returns processing statistics.

### GET /api/articles
Returns recent articles (limit 50).

### GET /api/flagged
Returns articles flagged for human review.

### POST /api/webhook
Webhook endpoint for external article submission.

**Body:**
```json
{
  "url": "https://example.com/article",
  "headline": "Breaking News",
  "content": "Optional full text",
  "source": "Source Name"
}
```

## Deployment

Deploy to Vercel:

```bash
vercel --prod
```

Add environment variables in Vercel dashboard.

## Architecture

1. **Ingestion Layer** (`lib/rss-ingestion.ts`): Fetches RSS feeds, extracts full text
2. **Fact-Checking** (`lib/fact-checker.ts`): Verifies claims using search API
3. **AI Writer** (`lib/ai-writer.ts`): Generates professional summaries
4. **Database** (`lib/supabase.ts`): Stores and retrieves articles
5. **Processor** (`lib/news-processor.ts`): Orchestrates the pipeline
6. **Frontend** (`app/page.tsx`): Dashboard for monitoring and triggering processing

## License

MIT
