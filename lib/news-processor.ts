import { fetchRSSFeeds, processRSSItem } from './rss-ingestion';
import { checkDuplicate, saveArticle, NewsArticle } from './supabase';
import { factCheckArticle } from './fact-checker';
import { generateNewsSummary } from './ai-writer';

export interface ProcessingResult {
  total: number;
  processed: number;
  duplicates: number;
  flagged: number;
  errors: number;
}

export async function processNewsFeeds(): Promise<ProcessingResult> {
  const result: ProcessingResult = {
    total: 0,
    processed: 0,
    duplicates: 0,
    flagged: 0,
    errors: 0,
  };

  try {
    console.log('Fetching RSS feeds...');
    const feedItems = await fetchRSSFeeds();
    result.total = feedItems.length;
    console.log(`Found ${feedItems.length} feed items`);

    for (const item of feedItems.slice(0, 10)) {
      try {
        const isDuplicate = await checkDuplicate(item.link, item.title);

        if (isDuplicate) {
          console.log(`Skipping duplicate: ${item.title}`);
          result.duplicates++;
          continue;
        }

        console.log(`Processing: ${item.title}`);
        const processedItem = await processRSSItem(item);

        if (!processedItem.fullText || processedItem.fullText.length < 100) {
          console.log(`Skipping article with insufficient content`);
          result.errors++;
          continue;
        }

        console.log('Fact-checking article...');
        const factCheck = await factCheckArticle(
          processedItem.headline,
          processedItem.fullText
        );

        if (factCheck.isFlagged) {
          console.log(`Article flagged for review: ${factCheck.notes}`);
          result.flagged++;
        }

        console.log('Generating AI summary...');
        const aiSummary = await generateNewsSummary(
          processedItem.headline,
          processedItem.fullText,
          factCheck.notes
        );

        const article: NewsArticle = {
          source_url: processedItem.sourceUrl,
          headline: processedItem.headline,
          full_text: processedItem.fullText,
          summary: aiSummary.summary,
          author: processedItem.author,
          published_at: processedItem.publishedAt,
          source_name: processedItem.sourceName,
          fact_check_status: factCheck.isFlagged
            ? 'flagged'
            : factCheck.isVerified
            ? 'verified'
            : 'pending',
          fact_check_notes: factCheck.notes,
          processed_at: new Date().toISOString(),
        };

        const savedId = await saveArticle(article);
        if (savedId) {
          console.log(`Saved article: ${savedId}`);
          result.processed++;
        } else {
          result.errors++;
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`Error processing item: ${item.title}`, error);
        result.errors++;
      }
    }
  } catch (error) {
    console.error('Error in processNewsFeeds:', error);
  }

  return result;
}
