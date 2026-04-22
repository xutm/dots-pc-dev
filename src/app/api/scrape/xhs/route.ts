const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

interface NoteResult {
  url: string;
  title: string;
  content: string;
  tags: string[];
  error?: string;
}

async function resolveUrl(url: string): Promise<string> {
  url = url.trim();
  // Handle short links by following redirects
  if (url.includes('xhslink.com')) {
    const res = await fetch(url, { headers: HEADERS, redirect: 'follow' });
    return res.url;
  }
  return url;
}

function extractNoteId(url: string): string | null {
  // Match /explore/xxx or /discovery/item/xxx
  const match = url.match(/(?:explore|discovery\/item)\/([a-f0-9]+)/);
  return match?.[1] || null;
}

async function scrapeNote(rawUrl: string): Promise<NoteResult> {
  try {
    const url = await resolveUrl(rawUrl);
    const noteId = extractNoteId(url);

    const res = await fetch(url, { headers: HEADERS });
    if (!res.ok) {
      return { url: rawUrl, title: '', content: '', tags: [], error: `HTTP ${res.status}` };
    }

    const html = await res.text();

    // Strategy 1: Parse __INITIAL_STATE__
    const stateMatch = html.match(new RegExp('window\\.__INITIAL_STATE__\\s*=\\s*({.+?})\\s*<\\/script>', 's'));
    if (stateMatch && noteId) {
      try {
        const sanitized = stateMatch[1].replace(/\bundefined\b/g, 'null');
        const state = JSON.parse(sanitized);
        const noteMap = state?.note?.noteDetailMap;
        const noteData = noteMap?.[noteId]?.note;

        if (noteData) {
          const tags = (noteData.tagList || []).map((t: { name: string }) => t.name).filter(Boolean);
          return {
            url: rawUrl,
            title: noteData.title || '',
            content: noteData.desc || '',
            tags,
          };
        }
      } catch {
        // Fall through to meta tag strategy
      }
    }

    // Strategy 2: Parse meta tags
    const titleMatch = html.match(/<meta\s+(?:name|property)="og:title"\s+content="([^"]*?)"/i);
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*?)"/i);
    const keywordsMatch = html.match(/<meta\s+name="keywords"\s+content="([^"]*?)"/i);

    const title = titleMatch?.[1] || '';
    const content = descMatch?.[1] || '';
    const tags = keywordsMatch?.[1]?.split(',').map(t => t.trim()).filter(Boolean) || [];

    if (!title && !content) {
      return { url: rawUrl, title: '', content: '', tags: [], error: '无法解析笔记内容' };
    }

    return { url: rawUrl, title, content, tags };
  } catch (err) {
    return { url: rawUrl, title: '', content: '', tags: [], error: String(err) };
  }
}

export async function POST(req: Request) {
  const { urls } = await req.json() as { urls: string[] };

  if (!urls || urls.length === 0) {
    return Response.json({ error: '请提供至少一个链接' }, { status: 400 });
  }

  if (urls.length > 10) {
    return Response.json({ error: '最多支持 10 个链接' }, { status: 400 });
  }

  const results: NoteResult[] = [];
  for (const url of urls) {
    const result = await scrapeNote(url);
    results.push(result);
    // Delay between requests to avoid rate limiting
    if (urls.length > 1) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  return Response.json({ notes: results });
}
