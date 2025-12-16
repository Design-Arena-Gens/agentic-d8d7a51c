import { NextRequest, NextResponse } from 'next/server';
import { checkDuplicate, saveArticle, NewsArticle } from '@/lib/supabase';
import { factCheckArticle } from '@/lib/fact-checker';
import { generateNewsSummary } from '@/lib/ai-writer';
import { extractFullText } from '@/lib/rss-ingestion';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { url, headline, content, source } = body;

    if (!url || !headline) {
      return NextResponse.json(
        { error: 'Missing required fields: url and headline' },
        { status: 400 }
      );
    }

    const isDuplicate = await checkDuplicate(url, headline);
    if (isDuplicate) {
      return NextResponse.json({
        success: false,
        message: 'Duplicate article detected',
      });
    }

    let fullText = content;
    if (!fullText || fullText.length < 100) {
      fullText = await extractFullText(url);
    }

    if (!fullText || fullText.length < 100) {
      return NextResponse.json(
        { error: 'Unable to extract sufficient content' },
        { status: 400 }
      );
    }

    const factCheck = await factCheckArticle(headline, fullText);
    const aiSummary = await generateNewsSummary(headline, fullText, factCheck.notes);

    const article: NewsArticle = {
      source_url: url,
      headline,
      full_text: fullText,
      summary: aiSummary.summary,
      source_name: source || 'Webhook',
      published_at: new Date().toISOString(),
      fact_check_status: factCheck.isFlagged
        ? 'flagged'
        : factCheck.isVerified
        ? 'verified'
        : 'pending',
      fact_check_notes: factCheck.notes,
      processed_at: new Date().toISOString(),
    };

    const savedId = await saveArticle(article);

    if (!savedId) {
      return NextResponse.json(
        { error: 'Failed to save article' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      articleId: savedId,
      factCheckStatus: article.fact_check_status,
    });
  } catch (error) {
    console.error('Error in /api/webhook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
