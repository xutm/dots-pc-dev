'use client';

import { useState, useEffect } from 'react';
import { File } from 'lucide-react';

/* ── Types ── */
export interface SkillDetailData {
  icon: string;
  name: string;
  description: string;
  detail: string;
  version: string;
  author: string;
  isOfficial?: boolean;
  files?: Record<string, string>;
  examples?: { input: string; output: string }[];
  installed?: boolean;
}

export interface SkillDetailContentProps {
  skill: SkillDetailData;
  /** Extra badges rendered after the name (e.g. status tags) */
  extraBadges?: React.ReactNode;
  /** Actions rendered at the top-right of the header */
  actions?: React.ReactNode;
  /** Footer slot (buttons, etc.) */
  footer?: React.ReactNode;
  /** Custom third meta card content. Defaults to usage count. */
  thirdMeta?: { label: string; value: React.ReactNode };
  /** Hide the files section (e.g. when a file browser is shown separately) */
  hideFiles?: boolean;
}

/* ── Helpers ── */
function getUsageCount(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
  }
  const count = 200 + Math.abs(hash % 9800);
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function ExampleChat({ input, output }: { input: string; output: string }) {
  const [showInput, setShowInput] = useState(false);
  const [showOutput, setShowOutput] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShowInput(true));
    const t = setTimeout(() => setShowOutput(true), 500);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{
        display: 'flex', justifyContent: 'flex-end',
        opacity: showInput ? 1 : 0, transform: showInput ? 'translateY(0)' : 'translateY(8px)',
        transition: 'opacity 0.3s ease-out, transform 0.3s ease-out',
      }}>
        <div style={{
          maxWidth: '75%', padding: '8px 14px', fontSize: '13px', lineHeight: '1.4',
          background: '#f0f0f0', borderRadius: '18px 18px 5px 18px', color: '#1a1a1a',
        }}>
          {input}
        </div>
      </div>
      <div style={{
        display: 'flex', justifyContent: 'flex-start',
        opacity: showOutput ? 1 : 0, transform: showOutput ? 'translateY(0)' : 'translateY(8px)',
        transition: 'opacity 0.3s ease-out, transform 0.3s ease-out',
      }}>
        <div style={{
          maxWidth: '80%', fontSize: '13px', lineHeight: '1.5', color: '#1a1a1a',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {output}
        </div>
      </div>
    </div>
  );
}

/* ── Main Component ── */
export function SkillDetailContent({
  skill,
  extraBadges,
  actions,
  footer,
  thirdMeta,
  hideFiles,
}: SkillDetailContentProps) {
  const files = skill.files || {};
  const examples = skill.examples || [];

  return (
    <>
      {/* Header */}
      <div className="flex items-start gap-3.5 mb-6">
        <div className="w-12 h-12 rounded-xl bg-[#f5f5f5] flex items-center justify-center text-2xl shrink-0">
          {skill.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="text-[18px] font-semibold text-dd-text">{skill.name}</h2>
            {skill.isOfficial && (
              <svg width="16" height="16" viewBox="0 0 24 24" className="shrink-0">
                <circle cx="12" cy="12" r="11" fill="var(--dd-accent)" />
                <path d="M7 12.5l3 3 7-7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
            )}
            {extraBadges}
          </div>
          <p className="text-[13px] text-dd-text-secondary mt-0.5">{skill.description}</p>
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {/* Meta cards */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
          <span className="text-[15px] font-semibold text-dd-text flex items-center gap-1">
            {skill.author}
            {skill.isOfficial && <span className="text-dd-accent text-[10px]">✓</span>}
          </span>
          <span className="text-[11px] text-dd-text-tertiary mt-0.5">创建者</span>
        </div>
        <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
          <span className="text-[15px] font-semibold text-dd-text">{skill.version}</span>
          <span className="text-[11px] text-dd-text-tertiary mt-0.5">版本</span>
        </div>
        <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
          <span className="text-[15px] font-semibold text-dd-text">
            {thirdMeta ? thirdMeta.value : getUsageCount(skill.name)}
          </span>
          <span className="text-[11px] text-dd-text-tertiary mt-0.5">
            {thirdMeta ? thirdMeta.label : '使用人数'}
          </span>
        </div>
      </div>

      {/* Detail */}
      {skill.detail && (
        <div className="mb-4">
          <p className="text-[14px] text-dd-text leading-6">{skill.detail}</p>
        </div>
      )}

      {/* Files */}
      {!hideFiles && Object.keys(files).length > 0 && (
        <div className="mb-4 py-4">
          <div className="text-[12px] font-semibold text-dd-text-secondary mb-2.5">包含文件</div>
          <div className="flex flex-col gap-1">
            {Object.keys(files).map((fileName) => (
              <div key={fileName} className="flex items-center gap-2 text-[12px] text-dd-text-secondary">
                <File width={12} height={12} strokeWidth={1.5} className="shrink-0 text-dd-text-tertiary" />
                <span>{fileName}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Examples */}
      {examples.length > 0 && (
        <div className="mb-6">
          <div className="text-[12px] font-semibold text-dd-text-secondary mb-3">示例</div>
          <div className="rounded-xl border border-[rgba(0,0,0,0.06)] bg-[#fafafa] p-4">
            {examples.map((ex, i) => (
              <ExampleChat key={i} input={ex.input} output={ex.output} />
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      {footer}
    </>
  );
}
