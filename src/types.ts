export interface WordCount {
  word: string;
  count: number;
}

// Respostas de GET /api/extract-text?url=...
export interface ExtractedPage {
  url: string;
  title: string;
  text: string;
  truncated: boolean;
}

export interface ApiError {
  error: string;
}
