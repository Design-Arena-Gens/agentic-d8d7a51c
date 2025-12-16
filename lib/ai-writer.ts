import OpenAI from 'openai';

const getOpenAI = () => {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'placeholder-key',
  });
};

let openaiInstance: OpenAI | null = null;

const openai = typeof window === 'undefined' && process.env.OPENAI_API_KEY
  ? getOpenAI()
  : null as any;

export interface ArticleSummary {
  summary: string;
  keyPoints: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
}

const STYLE_GUIDE = `
You are a professional journalist writing in the Inverted Pyramid style.

RULES:
1. Lead Paragraph: Most important information first (Who, What, When, Where, Why, How)
2. Supporting Details: Expand on the lead with context and background
3. Additional Information: Less critical details last
4. Objectivity: Neutral tone, no opinion or bias
5. Clarity: Short sentences, active voice, simple language
6. Attribution: Always cite sources for claims
7. Accuracy: Stick to verifiable facts only

FORMAT:
- 3-5 paragraphs
- 150-250 words
- Professional, clear, factual
- No clickbait or sensationalism
`;

export async function generateNewsSummary(
  headline: string,
  fullText: string,
  factCheckNotes?: string
): Promise<ArticleSummary> {
  try {
    if (!openaiInstance && typeof window === 'undefined') {
      openaiInstance = getOpenAI();
    }

    const client = openaiInstance || openai;

    if (!client || !process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI client not configured');
    }
    const prompt = `${STYLE_GUIDE}

ORIGINAL HEADLINE: ${headline}

SOURCE CONTENT:
${fullText.substring(0, 3000)}

${factCheckNotes ? `FACT-CHECK NOTES: ${factCheckNotes}\n` : ''}

Write a concise, professional news summary following the Inverted Pyramid style. Focus on verified facts only.`;

    const completion = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: STYLE_GUIDE,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const summary = completion.choices[0]?.message?.content || '';

    const keyPointsPrompt = `Extract 3-5 key points from this news summary as bullet points:\n\n${summary}`;

    const keyPointsCompletion = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'user',
          content: keyPointsPrompt,
        },
      ],
      temperature: 0.2,
      max_tokens: 200,
    });

    const keyPointsText = keyPointsCompletion.choices[0]?.message?.content || '';
    const keyPoints = keyPointsText
      .split('\n')
      .filter((line: string) => line.trim().startsWith('-') || line.trim().startsWith('•'))
      .map((line: string) => line.replace(/^[-•]\s*/, '').trim())
      .filter((point: string) => point.length > 0);

    const sentimentPrompt = `Analyze the sentiment of this news article. Respond with only one word: positive, neutral, or negative.\n\n${summary}`;

    const sentimentCompletion = await client.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'user',
          content: sentimentPrompt,
        },
      ],
      temperature: 0.1,
      max_tokens: 10,
    });

    const sentimentText = (
      sentimentCompletion.choices[0]?.message?.content || 'neutral'
    ).toLowerCase();
    const sentiment = ['positive', 'negative'].includes(sentimentText)
      ? (sentimentText as 'positive' | 'negative')
      : 'neutral';

    return {
      summary,
      keyPoints,
      sentiment,
    };
  } catch (error) {
    console.error('Error generating AI summary:', error);
    return {
      summary: fullText.substring(0, 500) + '...',
      keyPoints: ['Summary generation failed'],
      sentiment: 'neutral',
    };
  }
}
