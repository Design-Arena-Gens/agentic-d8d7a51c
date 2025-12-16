'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);

  const { data: articles, mutate } = useSWR('/api/articles', fetcher, {
    refreshInterval: 10000,
  });

  const { data: flagged } = useSWR('/api/flagged', fetcher, {
    refreshInterval: 15000,
  });

  const processNews = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch('/api/process', { method: 'POST' });
      const result = await response.json();
      setLastResult(result);
      mutate();
    } catch (error) {
      console.error('Error processing news:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">AI News Agent</h1>
          <p className="mt-1 text-sm text-gray-600">
            Automated news ingestion, fact-checking, and AI-powered journalism
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <button
              onClick={processNews}
              disabled={isProcessing}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {isProcessing ? 'Processing...' : 'Process News Feeds'}
            </button>

            {lastResult && (
              <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Last Processing Result:</h3>
                <div className="text-sm text-blue-800 space-y-1">
                  <p>Total Items: {lastResult.total}</p>
                  <p>Processed: {lastResult.processed}</p>
                  <p>Duplicates Skipped: {lastResult.duplicates}</p>
                  <p>Flagged for Review: {lastResult.flagged}</p>
                  <p>Errors: {lastResult.errors}</p>
                </div>
              </div>
            )}
          </div>

          {flagged && flagged.length > 0 && (
            <div className="mb-8 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
              <h2 className="text-xl font-bold text-yellow-900 mb-2">
                ⚠️ Flagged Articles ({flagged.length})
              </h2>
              <p className="text-sm text-yellow-800 mb-4">
                These articles require human review due to potential fact-checking issues.
              </p>
              <div className="space-y-4">
                {flagged.slice(0, 5).map((article: any) => (
                  <div key={article.id} className="bg-white p-4 rounded-lg shadow">
                    <h3 className="font-semibold text-gray-900 mb-2">{article.headline}</h3>
                    <p className="text-sm text-gray-600 mb-2">{article.source_name}</p>
                    <p className="text-sm text-yellow-700 bg-yellow-100 p-2 rounded">
                      {article.fact_check_notes}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Articles</h2>

              {!articles && (
                <div className="text-center py-12 text-gray-500">
                  Loading articles...
                </div>
              )}

              {articles && articles.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  No articles yet. Click &quot;Process News Feeds&quot; to start ingestion.
                </div>
              )}

              <div className="space-y-6">
                {articles?.map((article: any) => (
                  <article key={article.id} className="border-b pb-6 last:border-b-0">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-xl font-semibold text-gray-900 flex-1">
                        {article.headline}
                      </h3>
                      <span
                        className={`ml-4 px-3 py-1 text-xs font-semibold rounded-full ${
                          article.fact_check_status === 'verified'
                            ? 'bg-green-100 text-green-800'
                            : article.fact_check_status === 'flagged'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {article.fact_check_status}
                      </span>
                    </div>

                    <div className="text-sm text-gray-600 mb-3">
                      <span className="font-medium">{article.source_name}</span>
                      {article.author && <span> • {article.author}</span>}
                      <span> • {new Date(article.published_at).toLocaleDateString()}</span>
                    </div>

                    <p className="text-gray-700 mb-3 leading-relaxed">{article.summary}</p>

                    <a
                      href={article.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Read Original Source →
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
