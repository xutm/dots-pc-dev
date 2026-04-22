'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { UIMessage } from '@ai-sdk/react';
import { Check, CircleX, ChevronRight, ArrowUpRight, Copy, Pencil, RotateCw } from 'lucide-react';
import { SkillCard, type SkillCreatedData } from './SkillCard';
import { ChartBlock } from './ChartBlock';
import { useUIStore, type SourceItem } from '@/store/uiStore';
import { SkillDetailModal } from '@/components/SkillDetailModal';

interface ToolMeta {
  icon: string;
  label: string;
  pending: string;
  success: string;
  error: string;
}

function toolMeta(icon: string, label: string, overrides?: Partial<ToolMeta>): ToolMeta {
  return { icon, label, pending: `${label}中`, success: `${label}完成`, error: `${label}失败`, ...overrides };
}

const TOOL_META: Record<string, ToolMeta> = {
  initSandbox: toolMeta('🧱', '初始化沙盒', { success: '沙盒已就绪' }),
  readFile:    toolMeta('📄', '读取文件'),
  writeFile:   toolMeta('✍️', '写入文件'),
  runCommand:  toolMeta('🖥️', '执行命令'),
  listFiles:   toolMeta('📂', '查看目录', { success: '目录读取完成' }),
  showForm:    toolMeta('📝', '展示表单', { success: '表单已展示' }),
  web_search:  toolMeta('🔍', '网络搜索'),
  // Job-hunting-pack tools
  scope_resolver:              toolMeta('🎯', '解析求职范围', { success: '范围已确认' }),
  xhs_query_builder:           toolMeta('🔧', '生成搜索词', { success: '搜索词已生成' }),
  xhs_search:                  toolMeta('📕', '小红书搜索'),
  company_reputation_signals:  toolMeta('📊', '口碑分析'),
  opinion_share_chart:         toolMeta('📈', '生成占比图', { success: '占比图已生成' }),
  distribution_chart:          toolMeta('📉', '生成分布图', { success: '分布图已生成' }),
  markdown_report_writer:      toolMeta('📝', '生成报告', { success: '报告已生成' }),
};

type ToolPart = {
  type: string;
  toolName?: string;
  toolCallId?: string;
  title?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: { approved?: boolean; reason?: string };
  args?: unknown;
  result?: unknown;
};

const ARGS_KEY: Record<string, string> = {
  readFile: 'path', listFiles: 'path', writeFile: 'path', runCommand: 'command', web_search: 'query',
  scope_resolver: 'module', xhs_query_builder: 'module', xhs_search: 'queries',
  company_reputation_signals: 'company', markdown_report_writer: 'title',
};

function ToolCallLine({ part }: { part: ToolPart }) {
  const [expanded, setExpanded] = useState(false);
  const toolName = part.toolName || part.type.replace('tool-', '');
  const fallbackLabel = part.title || toolName;
  const meta = TOOL_META[toolName] || toolMeta('🧩', fallbackLabel, { pending: `${fallbackLabel}处理中`, success: `${fallbackLabel}已完成` });
  const input = (part.input ?? part.args) as Record<string, unknown> | undefined;
  const output = (part.output ?? part.result) as Record<string, unknown> | null | undefined;

  const getArgsDisplay = (): string => {
    const key = ARGS_KEY[toolName];
    return key && input ? String(input[key] || '') : '';
  };

  const isLoading = part.state === 'input-streaming'
    || part.state === 'input-available'
    || part.state === 'approval-requested';
  const hasResult = part.state === 'output-available'
    || part.state === 'output-error'
    || part.state === 'output-denied';
  const argsText: string = getArgsDisplay();
  const isDenied = part.state === 'output-denied'
    || (part.state === 'approval-responded' && part.approval?.approved === false);
  const isError = part.state === 'output-error' || isDenied;

  // Result summary for the inline display
  const getResultSummary = (): string | null => {
    if (part.state === 'output-error') {
      return part.errorText ? `错误: ${part.errorText.slice(0, 60)}` : meta.error;
    }
    if (isDenied) {
      return part.approval?.reason || '调用已拒绝';
    }
    if (!output) return null;
    if (toolName === 'web_search' && Array.isArray(output.results)) {
      return `找到 ${output.results.length} 条结果`;
    }
    if (output.error) return `错误: ${String(output.error).slice(0, 60)}`;
    if (output.status) return String(output.status);
    if (output.success) return '完成';
    if (output.stdout !== undefined) {
      const code = Number(output.exitCode);
      if (code !== 0) return `退出码 ${code}`;
      const out = String(output.stdout).trim();
      return out ? out.split('\n')[0].slice(0, 80) : '完成';
    }
    const textBody = output.content ?? output.output;
    if (textBody !== undefined) {
      const c = String(textBody).trim();
      return c.split('\n')[0].slice(0, 60) + (c.length > 60 ? '...' : '');
    }
    return '完成';
  };

  const outputTextBody = output?.content ?? output?.output;
  const hasExpandableResult = part.state === 'output-error'
    || !!(output && (output.stdout || outputTextBody || output.error));
  const resultSummary: string | null = getResultSummary();
  const mainText = isLoading
    ? meta.pending
    : isError
      ? meta.error
      : meta.success;
  const expandedContent = part.state === 'output-error'
    ? part.errorText
    : output;

  return (
    <div className="my-0.5">
      {/* Main line */}
      <div
        className={`flex items-center gap-2 text-[13px] py-1 ${hasExpandableResult ? 'cursor-pointer' : ''}`}
        onClick={() => hasExpandableResult && setExpanded(!expanded)}
      >
        {/* Status icon */}
        {isLoading ? (
          <div className="w-3 h-3 border-2 border-dd-accent/30 border-t-dd-accent rounded-full animate-spin shrink-0" />
        ) : isError ? (
          <CircleX size={13} strokeWidth={2.5} className="shrink-0 text-red-500" />
        ) : (
          <Check size={13} strokeWidth={2.5} className="shrink-0 text-dd-accent" />
        )}

        {/* Label */}
        <span className={`font-medium shrink-0 ${isError ? 'text-red-500' : 'text-dd-accent'}`}>
          {meta.icon} {mainText}
        </span>

        {/* Args */}
        {argsText && (
          <code className="text-[12px] text-dd-text-tertiary truncate max-w-[300px]">
            {argsText}
          </code>
        )}

        {/* Loading shimmer */}
        {isLoading && (
          <span className="text-[11px] text-dd-text-tertiary thinking-shimmer ml-auto shrink-0">进行中</span>
        )}

        {/* Result summary */}
        {hasResult && resultSummary && !isLoading && (
          <span className={`text-[12px] ml-auto shrink-0 truncate max-w-[200px] ${isError ? 'text-red-400' : 'text-dd-text-tertiary'}`}>
            {resultSummary}
          </span>
        )}

        {/* Expand indicator */}
        {hasExpandableResult && !isLoading && (
          <ChevronRight size={12} className={`shrink-0 text-dd-text-tertiary transition-transform ${expanded ? 'rotate-90' : ''}`} />
        )}
      </div>

      {/* Expanded result */}
      {expanded && expandedContent && (
        <div className="ml-5 mt-1 mb-2 px-3 py-2 rounded-lg bg-[#f9f9f9] max-h-[200px] overflow-y-auto">
          {part.state === 'output-error' ? (
            <pre className="text-[12px] text-red-500 whitespace-pre-wrap font-mono">{String(part.errorText || meta.error)}</pre>
          ) : output?.error ? (
            <pre className="text-[12px] text-red-500 whitespace-pre-wrap font-mono">{String(output.error)}</pre>
          ) : output?.stdout !== undefined ? (
            <pre className="text-[12px] text-dd-text whitespace-pre-wrap font-mono leading-5">
              {String(output.stdout || '')}
              {output.stderr ? <span className="text-yellow-600">{"\n" + String(output.stderr)}</span> : null}
            </pre>
          ) : outputTextBody !== undefined ? (
            <pre className="text-[12px] text-dd-text whitespace-pre-wrap font-mono leading-5">
              {String(outputTextBody).slice(0, 3000)}
            </pre>
          ) : (
            <span className="text-[12px] text-dd-text-secondary">{JSON.stringify(expandedContent, null, 2)}</span>
          )}
        </div>
      )}
    </div>
  );
}

function isToolPart(part: { type: string }): boolean {
  return part.type.startsWith('tool-') || part.type === 'dynamic-tool';
}

const SKILLS_USED_RE = /<!--SKILLS_USED:([\s\S]*?)-->/;
const SKILL_MARKER_RE = /<!--SKILL_CREATED:([\s\S]*?)-->/;
const XHS_NOTES_RE = /<!--XHS_NOTES:([\s\S]*?)-->/;
const SOURCES_RE = /<!--SOURCES:([\s\S]*?)-->/;

interface XhsNoteLink {
  url: string;
  title: string;
}

function extractXhsNotes(text: string): { cleanText: string; notes: XhsNoteLink[] } {
  const match = text.match(XHS_NOTES_RE);
  if (!match) return { cleanText: text, notes: [] };
  try {
    const notes = JSON.parse(match[1]) as XhsNoteLink[];
    // Remove the marker AND the full note content that follows — only show the summary line
    const cleanText = text
      .replace(XHS_NOTES_RE, '')
      .replace(/请基于以下[\s\S]*$/, '')
      .trim();
    return { cleanText: cleanText || '基于以下笔记生成经验包', notes };
  } catch {
    return { cleanText: text, notes: [] };
  }
}

interface UsedSkill {
  id: string;
  name: string;
  icon: string;
}

function extractUsedSkills(text: string): { cleanText: string; skills: UsedSkill[] } {
  const match = text.match(SKILLS_USED_RE);
  if (!match) return { cleanText: text, skills: [] };
  try {
    const skills = JSON.parse(match[1]) as UsedSkill[];
    const cleanText = text.replace(SKILLS_USED_RE, '').trim();
    return { cleanText, skills };
  } catch {
    return { cleanText: text, skills: [] };
  }
}

function SkillTag({ skill }: { skill: UsedSkill }) {
  const [showDetail, setShowDetail] = useState(false);
  const [detail, setDetail] = useState<{
    name: string; icon: string; description: string; detail: string;
    version: string; author: string; isOfficial?: boolean; files: Record<string, string>;
    examples?: { input: string; output: string }[];
  } | null>(null);

  const handleClick = async () => {
    if (!detail) {
      try {
        const res = await fetch('/api/skills');
        const data = await res.json();
        const found = data.find((s: { id: string }) => s.id === skill.id);
        if (found) {
          setDetail({
            name: found.name,
            icon: found.icon,
            description: found.description,
            detail: found.detail,
            version: found.version,
            author: found.author,
            isOfficial: found.isOfficial,
            files: found.files || {},
            examples: found.examples || [],
          });
        }
      } catch {}
    }
    setShowDetail(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-dd-accent/8 text-[11px] hover:bg-dd-accent/15 transition-colors"
      >
        <span className="text-dd-text-tertiary">使用</span>
        <span className="text-dd-accent-dark font-medium">{skill.icon} {skill.name}</span>
        <span className="text-dd-text-tertiary">经验包</span>
      </button>

      {showDetail && detail && (
        <SkillDetailModal
          skill={detail}
          onClose={() => setShowDetail(false)}
        />
      )}
    </>
  );
}

function extractSources(text: string): { cleanText: string; sources: SourceItem[] } {
  const match = text.match(SOURCES_RE);
  if (!match) return { cleanText: text, sources: [] };
  try {
    const sources = JSON.parse(match[1]) as SourceItem[];
    const cleanText = text.replace(SOURCES_RE, '').trim();
    return { cleanText, sources };
  } catch {
    return { cleanText: text, sources: [] };
  }
}

// Inline citation badge: renders [citation:N] markers as clickable badges
const CITATION_RE = /\[citation:(\d+)\]/;

function renderTextWithCitations(text: string, sources: SourceItem[], onOpenSources: () => void): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(CITATION_RE.source, 'g');

  while ((match = re.exec(text)) !== null) {
    // Text before the citation
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const idx = parseInt(match[1], 10) - 1; // 1-based to 0-based
    const source = sources[idx];
    if (source) {
      const siteName = source.siteName || (() => { try { return new URL(source.url).hostname.replace('www.', ''); } catch { return '来源'; } })();
      parts.push(
        <button
          key={`cite-${match.index}`}
          onClick={(e) => { e.stopPropagation(); onOpenSources(); }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-black/[0.05] text-[11px] font-medium text-[rgba(0,0,0,0.5)] hover:bg-black/[0.08] transition-colors align-baseline cursor-pointer"
          title={source.title}
        >
          {source.favicon ? (
            <img src={source.favicon} alt="" width={12} height={12} className="rounded-sm" />
          ) : (
            <img
              src={`https://www.google.com/s2/favicons?domain=${(() => { try { return new URL(source.url).hostname; } catch { return ''; } })()}&sz=16`}
              alt=""
              width={12}
              height={12}
              className="rounded-sm"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          )}
          {siteName}
        </button>
      );
    } else {
      parts.push(text.slice(match.index, match.index + match[0].length));
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function getFaviconUrl(url: string, favicon?: string): string {
  if (favicon) return favicon;
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=16`;
  } catch {
    return '';
  }
}

function SourcesButton({ sources }: { sources: SourceItem[] }) {
  const openSourcesSidebar = useUIStore((s) => s.openSourcesSidebar);

  // Show up to 3 unique favicons
  const uniqueSites = sources.reduce<{ url: string; favicon: string }[]>((acc, s) => {
    const favicon = getFaviconUrl(s.url, s.favicon);
    if (favicon && !acc.find((a) => a.favicon === favicon)) {
      acc.push({ url: s.url, favicon });
    }
    return acc;
  }, []).slice(0, 4);

  return (
    <button
      onClick={() => openSourcesSidebar(sources)}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#f0f0f0] hover:bg-[#e5e5e5] transition-colors text-[12px] font-medium text-dd-text-secondary"
    >
      <span className="flex items-center -space-x-1">
        {uniqueSites.map((site, i) => (
          <img
            key={i}
            src={site.favicon}
            alt=""
            width={14}
            height={14}
            className="rounded-sm ring-1 ring-white"
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        ))}
      </span>
      <span>来源</span>
    </button>
  );
}

// Process React children from ReactMarkdown to replace [citation:N] text with badge components
function processChildrenCitations(
  children: React.ReactNode,
  sources: SourceItem[],
  onOpenSources: () => void
): React.ReactNode {
  if (!children) return children;
  if (typeof children === 'string') {
    if (!CITATION_RE.test(children)) return children;
    return renderTextWithCitations(children, sources, onOpenSources);
  }
  if (Array.isArray(children)) {
    return children.map((child, i) => {
      if (typeof child === 'string') {
        if (!CITATION_RE.test(child)) return child;
        const rendered = renderTextWithCitations(child, sources, onOpenSources);
        return <span key={i}>{rendered}</span>;
      }
      return child;
    });
  }
  return children;
}

function extractSkillData(text: string): { cleanText: string; skillData: SkillCreatedData | null } {
  const match = text.match(SKILL_MARKER_RE);
  if (!match) return { cleanText: text, skillData: null };
  try {
    const skillData = JSON.parse(match[1]) as SkillCreatedData;
    const cleanText = text.replace(SKILL_MARKER_RE, '').trim();
    return { cleanText, skillData };
  } catch {
    return { cleanText: text, skillData: null };
  }
}

interface Props {
  message: UIMessage;
  onEdit?: (text: string) => void;
  isLastAssistant?: boolean;
  onResend?: () => void;
}

export function MessageBubble({ message, onEdit, isLastAssistant, onResend }: Props) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const openSourcesSidebar = useUIStore((s) => s.openSourcesSidebar);

  if (isUser) {
    const rawText = message.parts
      .filter((p) => p.type === 'text')
      .map((p) => (p as { type: 'text'; text: string }).text)
      .join('');

    const { cleanText: textAfterSkills, skills: usedSkills } = extractUsedSkills(rawText);
    const { cleanText, notes: xhsNotes } = extractXhsNotes(textAfterSkills);

    const handleCopy = async () => {
      await navigator.clipboard.writeText(cleanText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };

    return (
      <div className="bubble-enter flex flex-col items-end gap-1 group/msg">
        {usedSkills.length > 0 && (
          <div className="flex items-center gap-1.5 mr-1 flex-wrap justify-end">
            {usedSkills.map((skill) => (
              <SkillTag key={skill.id} skill={skill} />
            ))}
          </div>
        )}
        {xhsNotes.length > 0 ? (
          <div className="max-w-[75%] rounded-2xl rounded-br-[6px] bg-[#f0f0f0] overflow-hidden">
            <div className="px-4 pt-3 pb-2 text-[14px] leading-6 tracking-[0.2px] text-dd-text">
              {cleanText}
            </div>
            <div className="px-3 pb-3 flex flex-col gap-1">
              {xhsNotes.map((note, i) => (
                <a
                  key={i}
                  href={note.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition-all group/link"
                >
                  <img src="/xhs.png" alt="小红书" width={20} height={20} className="shrink-0 rounded" />
                  <span className="text-[13px] text-dd-text group-hover/link:text-dd-accent-dark truncate flex-1 leading-5">
                    {note.title}
                  </span>
                  <ArrowUpRight size={12} className="shrink-0 text-dd-text-tertiary opacity-0 group-hover/link:opacity-100 transition-opacity" />
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-[75%] px-4 py-3 text-[14px] leading-6 tracking-[0.2px] bg-[#f0f0f0] rounded-[22px] rounded-br-[6px] text-dd-text">
            {cleanText}
          </div>
        )}
        {/* Hover actions */}
        <div className="flex items-center gap-1 mr-1 opacity-0 group-hover/msg:opacity-100 transition-opacity duration-150">
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors duration-150"
            title="复制"
          >
            {copied ? (
              <Check size={14} className="text-dd-accent" />
            ) : (
              <Copy size={14} />
            )}
          </button>
          <button
            onClick={() => onEdit?.(cleanText)}
            className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors duration-150"
            title="编辑"
          >
            <Pencil size={14} />
          </button>
        </div>
      </div>
    );
  }

  const assistantText = message.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { type: 'text'; text: string }).text)
    .join('');

  // Extract sources and skill data
  const { cleanText: textAfterSources, sources: messageSources } = extractSources(assistantText);
  const { cleanText: assistantCleanText } = extractSkillData(textAfterSources);

  const handleAssistantCopy = async () => {
    await navigator.clipboard.writeText(assistantCleanText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleOpenSources = () => {
    if (messageSources.length > 0) {
      openSourcesSidebar(messageSources);
    }
  };

  return (
    <div className="bubble-enter">
      <div className="text-[14px] leading-7 tracking-[0.2px] text-dd-text">
        {message.parts.map((part, i) => {
          if (part.type === 'text') {
            const rawText = (part as { type: 'text'; text: string }).text;
            // Strip sources marker from individual parts too
            const { cleanText: textNoSources, sources: partSources } = extractSources(rawText);
            const { cleanText, skillData } = extractSkillData(textNoSources);

            const allSources = partSources.length > 0 ? partSources : messageSources;
            const hasCitations = CITATION_RE.test(cleanText);

            // Chart-aware renderer: override <pre> to intercept ```chart blocks
            // before they get the dark code-block background from .prose-dd pre
            const chartComponents = {
              pre: ({ children }: { children?: React.ReactNode }) => {
                // ReactMarkdown renders fenced code as <pre><code class="language-X">…</code></pre>
                // Detect if the child <code> is a chart block
                const child = Array.isArray(children) ? children[0] : children;
                if (child && typeof child === 'object' && 'props' in child) {
                  const lang = (child.props.className || '').replace('language-', '');
                  if (lang === 'chart') {
                    return <ChartBlock code={String(child.props.children).replace(/\n$/, '')} />;
                  }
                }
                return <pre>{children}</pre>;
              },
            };

            return (
              <div key={i}>
                {cleanText && (
                  <div className="prose-dd">
                    {hasCitations && allSources.length > 0 ? (
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          ...chartComponents,
                          p: ({ children }) => {
                            const processed = processChildrenCitations(children, allSources, handleOpenSources);
                            return <p>{processed}</p>;
                          },
                        }}
                      >
                        {cleanText}
                      </ReactMarkdown>
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={chartComponents}>{cleanText}</ReactMarkdown>
                    )}
                  </div>
                )}
                {skillData && <SkillCard skill={skillData} />}
              </div>
            );
          }
          if (isToolPart(part)) {
            const toolPart = part as unknown as Parameters<typeof ToolCallLine>[0]['part'];
            const resolvedToolName = toolPart.toolName || toolPart.type.replace('tool-', '');
            if (resolvedToolName === 'showForm') {
              return null;
            }
            return <ToolCallLine key={i} part={toolPart} />;
          }
          return null;
        })}
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-2 mt-2">
        {isLastAssistant && (
          <div className="flex items-center gap-1">
            <button
              onClick={handleAssistantCopy}
              className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors duration-150"
              title="复制"
            >
              {copied ? (
                <Check size={14} className="text-dd-accent" />
              ) : (
                <Copy size={14} />
              )}
            </button>
            <button
              onClick={onResend}
              className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors duration-150"
              title="重新生成"
            >
              <RotateCw size={14} />
            </button>
          </div>
        )}
        {messageSources.length > 0 && (
          <SourcesButton sources={messageSources} />
        )}
      </div>
    </div>
  );
}
