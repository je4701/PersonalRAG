export interface Source {
  title: string;
  page: number | null;
  excerpt: string;
  score: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

export interface Document {
  id: string;
  name: string;
  type: string;
  chunks: number;
}
