import axios from 'axios';

export interface FactCheckResult {
  isVerified: boolean;
  isFlagged: boolean;
  notes: string;
  sources: string[];
}

export async function factCheckArticle(
  headline: string,
  fullText: string
): Promise<FactCheckResult> {
  const serperApiKey = process.env.SERPER_API_KEY;

  if (!serperApiKey) {
    return {
      isVerified: false,
      isFlagged: false,
      notes: 'Fact-checking disabled: No API key configured',
      sources: [],
    };
  }

  try {
    const query = `${headline} fact check verification`;

    const response = await axios.post(
      'https://google.serper.dev/search',
      {
        q: query,
        num: 5,
      },
      {
        headers: {
          'X-API-KEY': serperApiKey,
          'Content-Type': 'application/json',
        },
      }
    );

    const results = response.data.organic || [];
    const sources = results.map((r: any) => r.link);

    const factsInArticle = extractKeyClaims(fullText);

    let contradictions = 0;
    const verificationNotes: string[] = [];

    for (const fact of factsInArticle.slice(0, 3)) {
      const verification = await verifyClaimAgainstSources(fact, results);
      if (verification.contradicted) {
        contradictions++;
        verificationNotes.push(`Claim "${fact}" - ${verification.note}`);
      }
    }

    const isFlagged = contradictions > 0;
    const isVerified = contradictions === 0 && factsInArticle.length > 0;

    return {
      isVerified,
      isFlagged,
      notes: isFlagged
        ? `Flagged: ${contradictions} claim(s) require review. ${verificationNotes.join('; ')}`
        : 'All key claims verified against search results',
      sources,
    };
  } catch (error) {
    console.error('Error in fact-checking:', error);
    return {
      isVerified: false,
      isFlagged: false,
      notes: 'Fact-checking failed due to API error',
      sources: [],
    };
  }
}

function extractKeyClaims(text: string): string[] {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];

  const claims = sentences
    .filter((s) => {
      const lower = s.toLowerCase();
      return (
        (lower.includes('said') ||
          lower.includes('reported') ||
          lower.includes('announced') ||
          lower.includes('confirmed') ||
          lower.includes('according to')) &&
        s.length > 40 &&
        s.length < 300
      );
    })
    .slice(0, 5);

  return claims;
}

function verifyClaimAgainstSources(
  claim: string,
  searchResults: any[]
): { contradicted: boolean; note: string } {
  const claimKeywords = claim
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 4);

  for (const result of searchResults) {
    const snippet = (result.snippet || '').toLowerCase();

    if (
      snippet.includes('false') ||
      snippet.includes('debunked') ||
      snippet.includes('not true') ||
      snippet.includes('misinformation')
    ) {
      const matchCount = claimKeywords.filter((kw) => snippet.includes(kw)).length;
      if (matchCount >= 2) {
        return {
          contradicted: true,
          note: `Contradicted by ${result.title}`,
        };
      }
    }
  }

  return { contradicted: false, note: 'No contradictions found' };
}
