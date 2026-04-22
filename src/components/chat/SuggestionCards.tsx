'use client';

import { useRef, useState } from 'react';
import { X, ChevronLeft } from 'lucide-react';

const CHAT_SUGGESTIONS = [
  {
    icon: '🛂',
    title: '申根签制作',
    desc: '填写关键信息，快速生成符合签证要求的材料',
    prompt: '',
    skillId: 'schengen-visa-helper',
  },
  {
    icon: '🏠',
    title: '租房合同检查',
    desc: '检查租房合同中的风险条款和注意事项',
    prompt: '帮我检查一份租房合同，我需要关注哪些关键条款？',
  },
  {
    icon: '🎁',
    title: '礼物推荐',
    desc: '根据场景和预算推荐合适的礼物',
    prompt: '女朋友生日快到了，预算 500 元左右，有什么好的礼物推荐？',
  },
];

interface SkillSuggestion {
  icon: string;
  title: string;
  desc: string;
  prompt: string;
  skillId?: string;
  action?: 'file-import' | 'template-create' | 'xhs-import';
  disabled?: boolean;
}

const SKILL_SUGGESTIONS: SkillSuggestion[] = [
  {
    icon: '📋',
    title: '按照模板创建',
    desc: '从预设模板快速开始创建经验包',
    prompt: '',
    action: 'template-create',
  },
  {
    icon: '📕',
    title: '基于小红书笔记生成',
    desc: '输入笔记链接，自动总结经验生成经验包',
    prompt: '',
    action: 'xhs-import',
  },
  {
    icon: '📂',
    title: '导入本地经验包文件',
    desc: '支持 Skills 标准格式导入',
    prompt: '',
    action: 'file-import',
  },
];

const TEMPLATE_FIELDS = [
  { id: 'skillName', label: '经验包名称', placeholder: '例如：小红书爆款标题生成器', required: true },
  { id: 'skillGoal', label: '经验包目标', placeholder: '这个经验包帮用户解决什么问题？', required: true },
  { id: 'inputDesc', label: '用户需要提供什么', placeholder: '例如：产品名称、卖点关键词、目标人群', required: true },
  { id: 'outputDesc', label: '期望输出', placeholder: '例如：5 条标题 + 配套的正文开头', required: true },
];

interface Props {
  onClose: () => void;
  onSelect?: (prompt: string) => void;
  onDirectSend?: (text: string) => void;
  onSkillActivate?: (skillId: string) => void;
  onTemplateFormChange?: (active: boolean) => void;
  isSkillMode?: boolean;
}

export function SuggestionCards({ onClose, onSelect, onDirectSend, onSkillActivate, onTemplateFormChange, isSkillMode = false }: Props) {
  const suggestions = isSkillMode ? SKILL_SUGGESTIONS : CHAT_SUGGESTIONS;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [showXhsForm, setShowXhsForm] = useState(false);
  const [xhsUrls, setXhsUrls] = useState('');
  const [xhsLoading, setXhsLoading] = useState(false);
  const [xhsError, setXhsError] = useState('');
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({
    skillName: '', skillGoal: '', inputDesc: '', outputDesc: '',
  });

  const handleClick = (suggestion: SkillSuggestion) => {
    if (suggestion.disabled) return;
    if (suggestion.action === 'template-create') {
      setShowTemplateForm(true);
      setShowXhsForm(false);
      onTemplateFormChange?.(true);
      return;
    }
    if (suggestion.action === 'xhs-import') {
      setShowXhsForm(true);
      setShowTemplateForm(false);
      onTemplateFormChange?.(true);
      return;
    }
    if (suggestion.action === 'file-import') {
      fileInputRef.current?.click();
      return;
    }
    if (suggestion.skillId) {
      onSkillActivate?.(suggestion.skillId);
      return;
    }
    if (suggestion.prompt) {
      onSelect?.(suggestion.prompt);
    }
  };

  const handleTemplateSubmit = () => {
    const { skillName, skillGoal, inputDesc, outputDesc } = templateValues;
    if (!skillName.trim() || !skillGoal.trim() || !inputDesc.trim() || !outputDesc.trim()) return;

    const prompt = `请帮我创建一个经验包，信息如下：\n\n经验包名称：${skillName}\n经验包目标：${skillGoal}\n用户需要提供：${inputDesc}\n期望输出：${outputDesc}`;
    onSelect?.(prompt);
    setShowTemplateForm(false);
    onTemplateFormChange?.(false);
    setTemplateValues({ skillName: '', skillGoal: '', inputDesc: '', outputDesc: '' });
  };

  const handleXhsSubmit = async () => {
    const urls = xhsUrls
      .split(/[,，\n]/)
      .map(u => u.trim())
      .filter(u => u.length > 0);

    if (urls.length === 0) return;
    setXhsLoading(true);
    setXhsError('');

    try {
      const res = await fetch('/api/scrape/xhs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
      });
      const data = await res.json();

      if (!res.ok) {
        setXhsError(data.error || '抓取失败');
        return;
      }

      const notes = (data.notes || []).filter((n: { title: string; content: string; error?: string }) => !n.error && (n.title || n.content));

      if (notes.length === 0) {
        setXhsError('未能成功抓取任何笔记内容，请检查链接是否正确');
        return;
      }

      const noteLinks = notes.map((n: { url: string; title: string }) => ({
        url: n.url,
        title: n.title || n.url,
      }));

      const noteSummaries = notes.map((n: { url: string; title: string; content: string; tags: string[] }, i: number) => {
        let text = `### 笔记 ${i + 1}`;
        if (n.title) text += `\n标题：${n.title}`;
        if (n.content) text += `\n内容：${n.content}`;
        if (n.tags?.length) text += `\n标签：${n.tags.join('、')}`;
        return text;
      }).join('\n\n');

      // Marker with links for display, full content for model
      const marker = `<!--XHS_NOTES:${JSON.stringify(noteLinks)}-->`;
      const prompt = `${marker}请基于以下 ${notes.length} 篇小红书笔记的经验和知识，总结提炼出一个实用经验包。分析这些笔记的共同主题、核心方法论和实用技巧，创建一个能帮助其他人复用这些经验的经验包。\n\n${noteSummaries}`;

      setShowXhsForm(false);
      onTemplateFormChange?.(false);
      setXhsUrls('');
      onDirectSend?.(prompt);
    } catch {
      setXhsError('网络错误，请稍后重试');
    } finally {
      setXhsLoading(false);
    }
  };

  const canSubmitTemplate = TEMPLATE_FIELDS.every(
    (f) => !f.required || templateValues[f.id]?.trim()
  );

  return (
    <div className="px-8 pb-2">
      <div className="max-w-3xl mx-auto">
        {/* Hidden file input (placeholder, no actual upload) */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.txt,.json,.yaml,.yml"
          multiple
          className="hidden"
          onChange={(e) => {
            // Placeholder: file selected but no upload action
            e.target.value = '';
          }}
        />

        {/* Header */}
        {!isSkillMode && (
          <div className="flex items-center justify-end gap-3 mb-2">
            <button
              onClick={onClose}
              className="p-1 rounded-md text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
              title="关闭示例"
            >
              <X width={14} height={14} />
            </button>
          </div>
        )}

        {/* XHS import form */}
        {showXhsForm ? (
          <div className="bg-[#f5f5f5] rounded-2xl border border-[rgba(0,0,0,0.06)] overflow-hidden animate-[form-expand_0.25s_ease-out]">
            {/* Form header */}
            <div className="flex items-center gap-2.5 px-4 pt-4 pb-2">
              <button
                onClick={() => { setShowXhsForm(false); onTemplateFormChange?.(false); setXhsError(''); }}
                className="p-1 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors shrink-0"
                title="返回"
              >
                <ChevronLeft width={16} height={16} />
              </button>
              <div>
                <div className="text-[14px] font-medium text-dd-text">基于小红书笔记生成经验包</div>
                <div className="text-[12px] text-dd-text-tertiary">输入笔记链接，自动抓取内容并总结生成经验包</div>
              </div>
            </div>

            {/* URL input */}
            <div className="px-4 pb-3">
              <label className="text-[12px] font-medium text-dd-text-secondary mb-1.5 block">
                笔记链接 <span className="text-red-400 ml-0.5">*</span>
              </label>
              <textarea
                value={xhsUrls}
                onChange={(e) => setXhsUrls(e.target.value)}
                placeholder={"粘贴小红书笔记链接，多个链接用逗号或换行分隔\n\n例如：\nhttps://www.xiaohongshu.com/explore/abc123\nhttps://www.xiaohongshu.com/explore/def456"}
                rows={4}
                className="w-full px-3 py-2.5 rounded-lg bg-white border border-[rgba(0,0,0,0.08)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)] resize-none"
              />
              <div className="text-[11px] text-dd-text-tertiary mt-1.5">支持 xiaohongshu.com 和 xhslink.com 链接，最多 10 个</div>
              {xhsError && (
                <div className="text-[12px] text-red-500 mt-1.5">{xhsError}</div>
              )}
            </div>

            {/* Form footer */}
            <div className="flex items-center justify-between px-4 pb-4 pt-1">
              <div />
              <button
                onClick={handleXhsSubmit}
                disabled={!xhsUrls.trim() || xhsLoading}
                className={`px-5 h-8 rounded-full text-[13px] font-medium transition-all duration-200 flex items-center gap-1.5
                  ${xhsUrls.trim() && !xhsLoading
                    ? 'bg-dd-accent text-white hover:bg-dd-accent-hover active:scale-95'
                    : 'bg-dd-border text-dd-text-tertiary cursor-not-allowed'
                  }`}
              >
                {xhsLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    抓取中...
                  </>
                ) : '抓取并生成'}
              </button>
            </div>
          </div>
        ) : showTemplateForm ? (
          <div className="bg-[#f5f5f5] rounded-2xl border border-[rgba(0,0,0,0.06)] overflow-hidden animate-[form-expand_0.25s_ease-out]">
            {/* Form header */}
            <div className="flex items-center gap-2.5 px-4 pt-4 pb-2">
              <button
                onClick={() => { setShowTemplateForm(false); onTemplateFormChange?.(false); }}
                className="p-1 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors shrink-0"
                title="返回"
              >
                <ChevronLeft width={16} height={16} />
              </button>
              <div>
                <div className="text-[14px] font-medium text-dd-text">按照模板创建经验包</div>
                <div className="text-[12px] text-dd-text-tertiary">填写以下信息，快速生成一个经验包</div>
              </div>
            </div>

            {/* Form fields */}
            <div className="px-4 pb-3 flex flex-col gap-3">
              {TEMPLATE_FIELDS.map((field) => (
                <div key={field.id}>
                  <label className="text-[12px] font-medium text-dd-text-secondary mb-1.5 block">
                    {field.label}
                    {field.required && <span className="text-red-400 ml-0.5">*</span>}
                  </label>
                  <input
                    type="text"
                    value={templateValues[field.id] || ''}
                    onChange={(e) => setTemplateValues((prev) => ({ ...prev, [field.id]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[rgba(0,0,0,0.08)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
                  />
                </div>
              ))}
            </div>

            {/* Form footer */}
            <div className="flex items-center justify-between px-4 pb-4 pt-1">
              <div />
              <button
                onClick={handleTemplateSubmit}
                disabled={!canSubmitTemplate}
                className={`px-5 h-8 rounded-full text-[13px] font-medium transition-all duration-200
                  ${canSubmitTemplate
                    ? 'bg-dd-accent text-white hover:bg-dd-accent-hover active:scale-95'
                    : 'bg-dd-border text-dd-text-tertiary cursor-not-allowed'
                  }`}
              >
                创建经验包
              </button>
            </div>
          </div>
        ) : (
          /* Cards */
          <div className="flex gap-3">
            {suggestions.map((s) => {
              const isDisabled = 'disabled' in s && !!(s as SkillSuggestion).disabled;
              return (
                <button
                  key={s.title}
                  onClick={() => handleClick(s as SkillSuggestion)}
                  disabled={isDisabled}
                  className={`flex-1 flex items-center gap-3 px-3.5 py-3 rounded-xl border border-[rgba(0,0,0,0.05)] text-left transition-all duration-200
                    ${isDisabled
                      ? 'bg-[#fafafa] opacity-60 cursor-not-allowed'
                      : 'bg-[#f9f9f9] hover:bg-[#f5f5f5] hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] active:scale-[0.98]'
                    }`}
                >
                  <span className="text-lg shrink-0">{s.icon}</span>
                  <div className="min-w-0">
                    <span className="text-[13px] font-medium text-dd-text leading-5 block truncate">
                      {s.title}
                    </span>
                    <span className="text-[11px] text-dd-text-tertiary leading-4 block truncate">
                      {s.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
