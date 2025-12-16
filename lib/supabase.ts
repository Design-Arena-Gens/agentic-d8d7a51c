import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'placeholder-key';

let supabaseInstance: SupabaseClient | null = null;

export const getSupabase = () => {
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseKey);
  }
  return supabaseInstance;
};

export const supabase = getSupabase();

export interface NewsArticle {
  id?: string;
  source_url: string;
  headline: string;
  full_text: string;
  summary: string;
  author?: string;
  published_at: string;
  source_name: string;
  fact_check_status: 'pending' | 'verified' | 'flagged';
  fact_check_notes?: string;
  processed_at: string;
  similarity_hash?: string;
}

export async function checkDuplicate(url: string, headline: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('articles')
    .select('headline, source_url')
    .or(`source_url.eq.${url},headline.ilike.%${headline}%`);

  if (error) {
    console.error('Error checking duplicates:', error);
    return false;
  }

  if (data && data.length > 0) {
    const stringSimilarity = require('string-similarity');
    for (const existing of data) {
      if (existing.source_url === url) return true;
      const similarity = stringSimilarity.compareTwoStrings(
        headline.toLowerCase(),
        existing.headline.toLowerCase()
      );
      if (similarity > 0.9) return true;
    }
  }

  return false;
}

export async function saveArticle(article: NewsArticle): Promise<string | null> {
  const { data, error } = await supabase
    .from('articles')
    .insert([article])
    .select('id')
    .single();

  if (error) {
    console.error('Error saving article:', error);
    return null;
  }

  return data?.id || null;
}

export async function getArticles(limit: number = 50) {
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .order('processed_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching articles:', error);
    return [];
  }

  return data || [];
}

export async function getFlaggedArticles() {
  const { data, error } = await supabase
    .from('articles')
    .select('*')
    .eq('fact_check_status', 'flagged')
    .order('processed_at', { ascending: false });

  if (error) {
    console.error('Error fetching flagged articles:', error);
    return [];
  }

  return data || [];
}
