export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { steps: string[] }
  | { table: { head: string[]; rows: string[][] } }
  | { example: string };

export type Topic = 'investors' | 'investing' | 'founders' | 'facts';

export interface Guide {
  slug: string;
  title: string;
  /** One or two sentences that answer the title. Shown under it, in the index and in search results. */
  answer: string;
  topic: Topic;
  /** ISO date the facts were last checked against the sources. */
  checked: string;
  body: Block[];
  /** Questions readers ask next, with short answers. */
  faq: [string, string][];
  sources: [string, string][];
  related: string[];
}
