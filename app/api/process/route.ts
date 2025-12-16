import { NextResponse } from 'next/server';
import { processNewsFeeds } from '@/lib/news-processor';

export async function POST() {
  try {
    const result = await processNewsFeeds();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error in /api/process:', error);
    return NextResponse.json(
      { error: 'Failed to process news feeds' },
      { status: 500 }
    );
  }
}
