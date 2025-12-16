import Parser from 'rss-parser';
import axios from 'axios';
import * as cheerio from 'cheerio';

const parser = new Parser();

export interface RSSFeedItem {
  title: string;
  link: string;
  pubDate: string;
  content?: string;
  contentSnippet?: string;
  creator?: string;
  source?: string;
}

const RSS_FEEDS = [
  'https://news.google.com/rss',
  'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
  'https://feeds.bbci.co.uk/news/rss.xml',
  'https://www.theguardian.com/world/rss',
  'https://www.reddit.com/r/worldnews/.rss',
];

export async function fetchRSSFeeds(): Promise<RSSFeedItem[]> {
  const allItems: RSSFeedItem[] = [];

  for (const feedUrl of RSS_FEEDS) {
    try {
      const feed = await parser.parseURL(feedUrl);
      const items = feed.items.map((item) => ({
        title: item.title || '',
        link: item.link || '',
        pubDate: item.pubDate || new Date().toISOString(),
        content: item.content,
        contentSnippet: item.contentSnippet,
        creator: item.creator,
        source: feed.title || 'Unknown',
      }));
      allItems.push(...items);
    } catch (error) {
      console.error(`Error fetching RSS feed ${feedUrl}:`, error);
    }
  }

  return allItems;
}

export async function extractFullText(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    $('script, style, nav, header, footer, aside, iframe').remove();

    const articleSelectors = [
      'article',
      '[role="main"]',
      '.article-content',
      '.post-content',
      '.entry-content',
      'main',
    ];

    let content = '';
    for (const selector of articleSelectors) {
      const element = $(selector);
      if (element.length > 0) {
        content = element.text();
        break;
      }
    }

    if (!content) {
      content = $('body').text();
    }

    content = content.replace(/\s+/g, ' ').trim();

    return content.substring(0, 10000);
  } catch (error) {
    console.error(`Error extracting full text from ${url}:`, error);
    return '';
  }
}

export async function processRSSItem(item: RSSFeedItem): Promise<{
  headline: string;
  sourceUrl: string;
  fullText: string;
  publishedAt: string;
  author?: string;
  sourceName: string;
}> {
  const fullText = await extractFullText(item.link);

  return {
    headline: item.title,
    sourceUrl: item.link,
    fullText: fullText || item.contentSnippet || item.content || '',
    publishedAt: item.pubDate,
    author: item.creator,
    sourceName: item.source || 'Unknown',
  };
}
