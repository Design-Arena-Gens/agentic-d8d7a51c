import { NextResponse } from 'next/server';
import { getFlaggedArticles } from '@/lib/supabase';

export async function GET() {
  try {
    const flagged = await getFlaggedArticles();
    return NextResponse.json(flagged);
  } catch (error) {
    console.error('Error in /api/flagged:', error);
    return NextResponse.json(
      { error: 'Failed to fetch flagged articles' },
      { status: 500 }
    );
  }
}
