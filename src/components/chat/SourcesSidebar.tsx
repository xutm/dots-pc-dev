'use client';

import { X } from 'lucide-react';
import { useUIStore, type SourceItem } from '@/store/uiStore';

function getHostname(url: string): string {
  try { return new URL(url).hostname.replace('www.', ''); } catch { return ''; }
}

function getFaviconUrl(url: string, favicon?: string): string {
  if (favicon) return favicon;
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=32`;
  } catch {
    return '';
  }
}

function SourceCard({ source }: { source: SourceItem }) {
  const faviconUrl = getFaviconUrl(source.url, source.favicon);
  const hostname = getHostname(source.url);
  const hasCover = !!source.coverImage;
  const typeLabel = source.type === 'xhs' ? '小红书' : source.type === 'article' ? '文章' : '网页';

  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block group/card"
    >
      {hasCover ? (
        /* Card with cover image */
        <>
          <div className="overflow-hidden rounded-2xl border border-black/[0.08]">
            <img
              src={source.coverImage}
              alt=""
              className="w-full h-auto object-cover"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          </div>
          <div className="flex flex-col gap-2 p-3">
            <p className="text-[14px] font-medium leading-[1.4] text-[rgba(0,0,0,0.8)] line-clamp-2">
              {source.title}
            </p>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                {source.authorAvatar ? (
                  <img
                    src={source.authorAvatar}
                    alt=""
                    className="w-6 h-6 rounded-full shrink-0 border border-black/[0.02] bg-black/[0.03] object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                ) : faviconUrl ? (
                  <div className="w-6 h-6 rounded-full shrink-0 border-[0.5px] border-black/[0.08] flex items-center justify-center">
                    <img src={faviconUrl} alt="" className="w-[18px] h-[18px]" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                ) : null}
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <span className="text-[12px] leading-[1.2] text-[rgba(0,0,0,0.62)] truncate">
                    {source.authorName || source.siteName || hostname}
                  </span>
                  {source.date && (
                    <span className="text-[12px] leading-[1.2] text-[rgba(51,51,51,0.6)] truncate">
                      {source.date}
                    </span>
                  )}
                </div>
              </div>
              {source.likes !== undefined && (
                <div className="flex items-center gap-0.5 px-1 h-6 shrink-0">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-[rgba(0,0,0,0.62)]">
                    <path d="M8 14s-5.5-3.5-5.5-7.5C2.5 4 4 2.5 5.5 3S8 5 8 5s1-1.5 2.5-2 3 1 3 3.5S8 14 8 14z" stroke="currentColor" strokeWidth="1.2" fill="none" />
                  </svg>
                  <span className="text-[12px] text-[rgba(0,0,0,0.62)]">{source.likes}</span>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* Text-only card (web page style) */
        <>
          <div className="bg-[#fafafa] rounded-2xl overflow-hidden px-4 py-[15px] flex flex-col gap-2.5">
            <div className="relative">
              <span className="inline-flex items-center justify-center px-1.5 py-[3px] rounded bg-[rgba(41,143,233,0.05)] text-[10px] font-medium text-[#298fe9] leading-[14px] mr-1.5 float-left mt-0.5">
                {typeLabel}
              </span>
              <span className="text-[14px] font-medium leading-[1.4] text-[rgba(0,0,0,0.8)]">
                {source.title}
              </span>
            </div>
            {source.description && (
              <div className="text-[14px] leading-5 text-[rgba(0,0,0,0.62)] line-clamp-4 overflow-hidden">
                {source.date && (
                  <span className="text-[rgba(0,0,0,0.45)]">{source.date} </span>
                )}
                {source.description}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 p-3">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {faviconUrl ? (
                <div className="w-6 h-6 rounded-full shrink-0 border-[0.5px] border-black/[0.08] flex items-center justify-center">
                  <img src={faviconUrl} alt="" className="w-[18px] h-[18px]" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                </div>
              ) : null}
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <span className="text-[12px] leading-[1.2] text-[rgba(0,0,0,0.62)] truncate">
                  {source.siteName || source.authorName || hostname}
                </span>
                <span className="text-[12px] leading-[1.2] text-[rgba(51,51,51,0.6)] truncate">
                  {hostname}
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </a>
  );
}

export function SourcesSidebar() {
  const { sourcesSidebarOpen, sourcesSidebarItems, closeSourcesSidebar } = useUIStore();

  // Split items into two columns (masonry-style)
  const col1: SourceItem[] = [];
  const col2: SourceItem[] = [];
  sourcesSidebarItems.forEach((item, i) => {
    if (i % 2 === 0) col1.push(item);
    else col2.push(item);
  });

  return (
    <div
      className={`h-full border-l border-[#eaeaea] bg-white flex flex-col transition-all duration-300 ease-in-out shrink-0 ${
        sourcesSidebarOpen ? 'w-[454px] opacity-100' : 'w-0 opacity-0 overflow-hidden'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 h-[68px] shrink-0">
        <span className="text-[18px] font-semibold leading-[26px] text-[rgba(0,0,0,0.8)]">
          参考来源
        </span>
        <button
          onClick={closeSourcesSidebar}
          className="p-1 rounded-lg text-[rgba(0,0,0,0.45)] hover:text-[rgba(0,0,0,0.8)] hover:bg-black/[0.04] transition-colors"
        >
          <X size={24} />
        </button>
      </div>

      {/* Two-column masonry layout */}
      <div className="flex-1 overflow-y-auto px-6">
        <div className="flex gap-6">
          <div className="flex-1 flex flex-col gap-4">
            {col1.map((source, i) => (
              <SourceCard key={i * 2} source={source} />
            ))}
          </div>
          <div className="flex-1 flex flex-col gap-4">
            {col2.map((source, i) => (
              <SourceCard key={i * 2 + 1} source={source} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
