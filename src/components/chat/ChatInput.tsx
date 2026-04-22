'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, Check, Plus, Paperclip, Cable, ListTodo, LayoutGrid, ArrowUp } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { ALL_CONNECTORS } from '@/data/connectors';

interface InstalledSkill {
  id: string;
  name: string;
  icon: string;
  isLocal?: boolean;
}

export interface SubmittedSkill {
  id: string;
  name: string;
  icon: string;
}

interface FormField {
  id: string;
  type: 'text' | 'select' | 'multi-select' | 'date' | 'number' | 'textarea';
  label: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  defaultValue?: string;
}

interface FormSchema {
  title: string;
  description?: string;
  fields: FormField[];
  submitText?: string;
}

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  onSubmit: (skills: SubmittedSkill[], options?: { includeUI?: boolean }) => void;
  onFormSubmit?: (text: string, skills: SubmittedSkill[]) => void;
  onFormModeChange?: (active: boolean) => void;
  isLoading: boolean;
  isSkillMode?: boolean;
}

export function ChatInput({ input, setInput, onSubmit, onFormSubmit, onFormModeChange, isLoading, isSkillMode = false }: ChatInputProps) {
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [skillSubmenuOpen, setSkillSubmenuOpen] = useState(false);
  const [includeUI, setIncludeUI] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionIndex, setMentionIndex] = useState(0);
  const [selectedSkills, setSelectedSkills] = useState<InstalledSkill[]>([]);
  const [installedSkills, setInstalledSkills] = useState<InstalledSkill[]>([]);
  // Skill UI form state
  const [activeFormSchema, setActiveFormSchema] = useState<FormSchema | null>(null);
  const [activeFormSkill, setActiveFormSkill] = useState<InstalledSkill | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string | string[]>>({});
  const [skillFilesCache, setSkillFilesCache] = useState<Record<string, Record<string, string>>>({});
  const [pluginMenuOpen, setPluginMenuOpen] = useState(false);
  const [activePlugins, setActivePlugins] = useState<string[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const pluginMenuRef = useRef<HTMLDivElement>(null);
  const skillMenuRef = useRef<HTMLDivElement>(null);
  const mentionRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);

  // Auto-focus textarea on mount and when input is cleared (new chat)
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (input === '') {
      textareaRef.current?.focus();
    }
  }, [input]);

  // Fetch installed skills with files
  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then((data) => {
        const installed: InstalledSkill[] = [];
        const filesMap: Record<string, Record<string, string>> = {};
        for (const s of data) {
          if (!s.installed) continue;
          installed.push({ id: s.id, name: s.name, icon: s.icon, isLocal: !!s.isLocal });
          if (s.files && typeof s.files === 'object' && Object.keys(s.files).length > 0) {
            filesMap[s.id] = s.files;
          }
        }
        setInstalledSkills(installed);
        setSkillFilesCache(filesMap);
      })
      .catch(() => {});
  }, []);

  // Pick up pending skill from "try" button or suggestion cards
  const pendingSkill = useUIStore((s) => s.pendingSkill);
  useEffect(() => {
    if (!pendingSkill) return;
    useUIStore.getState().setPendingSkill(null);
    if (selectedSkills.some((s) => s.id === pendingSkill.id)) return;

    // Fetch files if not cached, then activate via handleSkillSelect
    if (skillFilesCache[pendingSkill.id]) {
      handleSkillSelect(pendingSkill);
    } else {
      fetch('/api/skills')
        .then((r) => r.json())
        .then((data) => {
          const found = data.find((s: { id: string }) => s.id === pendingSkill.id);
          if (found?.files && typeof found.files === 'object') {
            setSkillFilesCache((prev) => ({ ...prev, [pendingSkill.id]: found.files }));
            // Now activate with files available
            const files = found.files as Record<string, string>;
            if (files['ui.json']) {
              try {
                const schema = JSON.parse(files['ui.json']) as FormSchema;
                if (schema.fields?.length > 0) {
                  setActiveFormSchema(schema);
                  setActiveFormSkill(pendingSkill);
                  setSelectedSkills((prev) => prev.some((s) => s.id === pendingSkill.id) ? prev : [...prev, pendingSkill]);
                  const initial: Record<string, string | string[]> = {};
                  for (const f of schema.fields) {
                    initial[f.id] = f.type === 'multi-select' ? [] : (f.defaultValue || '');
                  }
                  setFormValues(initial);
                  onFormModeChange?.(true);
                  return;
                }
              } catch {}
            }
          }
          setSelectedSkills((prev) => prev.some((s) => s.id === pendingSkill.id) ? prev : [...prev, pendingSkill]);
        })
        .catch(() => {
          setSelectedSkills((prev) => prev.some((s) => s.id === pendingSkill.id) ? prev : [...prev, pendingSkill]);
        });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSkill]);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
      }
      if (skillMenuRef.current && !skillMenuRef.current.contains(e.target as Node)) {
        setSkillSubmenuOpen(false);
      }
      if (pluginMenuRef.current && !pluginMenuRef.current.contains(e.target as Node)) {
        setPluginMenuOpen(false);
      }
      if (mentionRef.current && !mentionRef.current.contains(e.target as Node)) {
        setMentionOpen(false);
      }
    };
    if (plusMenuOpen || mentionOpen || skillSubmenuOpen || pluginMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [plusMenuOpen, mentionOpen, skillSubmenuOpen, pluginMenuOpen]);

  // Check if a skill has ui.json and activate the form
  const handleSkillSelect = (skill: InstalledSkill) => {
    // Already selected?
    if (selectedSkills.some((s) => s.id === skill.id)) return;

    const files = skillFilesCache[skill.id];
    if (files?.['ui.json']) {
      try {
        const schema = JSON.parse(files['ui.json']) as FormSchema;
        if (schema.fields?.length > 0) {
          // Activate form mode
          setActiveFormSchema(schema);
          setActiveFormSkill(skill);
          setSelectedSkills((prev) => prev.some((s) => s.id === skill.id) ? prev : [...prev, skill]);
          const initial: Record<string, string | string[]> = {};
          for (const f of schema.fields) {
            initial[f.id] = f.type === 'multi-select' ? [] : (f.defaultValue || '');
          }
          setFormValues(initial);
          onFormModeChange?.(true);
          return;
        }
      } catch {}
    }
    // No form — just add as regular skill
    setSelectedSkills((prev) => prev.some((s) => s.id === skill.id) ? prev : [...prev, skill]);
  };

  const exitFormMode = () => {
    // Also remove the form skill from selected
    if (activeFormSkill) {
      setSelectedSkills((prev) => prev.filter((s) => s.id !== activeFormSkill.id));
    }
    setActiveFormSchema(null);
    setActiveFormSkill(null);
    setFormValues({});
    onFormModeChange?.(false);
  };

  const removeSkill = (skillId: string) => {
    setSelectedSkills((prev) => prev.filter((s) => s.id !== skillId));
    if (activeFormSkill?.id === skillId) {
      exitFormMode();
    }
  };

  const filteredSkills = installedSkills.filter(
    (s) =>
      !selectedSkills.find((sel) => sel.id === s.id) &&
      (mentionQuery === '' || s.name.includes(mentionQuery))
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);
    const cursorPos = e.target.selectionStart || 0;
    const textBeforeCursor = val.slice(0, cursorPos);
    const atIndex = textBeforeCursor.lastIndexOf('@');
    if (atIndex !== -1 && (atIndex === 0 || textBeforeCursor[atIndex - 1] === ' ' || textBeforeCursor[atIndex - 1] === '\n')) {
      const query = textBeforeCursor.slice(atIndex + 1);
      if (!query.includes(' ') && !query.includes('\n')) {
        setMentionQuery(query);
        setMentionOpen(true);
        setMentionIndex(0);
        return;
      }
    }
    setMentionOpen(false);
  };

  const insertSkill = (skill: InstalledSkill) => {
    const cursorPos = textareaRef.current?.selectionStart || input.length;
    const textBeforeCursor = input.slice(0, cursorPos);
    const atIndex = textBeforeCursor.lastIndexOf('@');
    const newInput = input.slice(0, atIndex) + input.slice(cursorPos);
    setInput(newInput);
    handleSkillSelect(skill);
    setMentionOpen(false);
    textareaRef.current?.focus();
  };

  const handleSubmit = () => {
    if (!input.trim() || isLoading) return;
    onSubmit(
      selectedSkills.map((s) => ({ id: s.id, name: s.name, icon: s.icon })),
      isSkillMode && includeUI ? { includeUI: true } : undefined
    );
    exitFormMode();
  };

  const handleFormSubmit = () => {
    if (!activeFormSchema || isLoading) return;
    const lines: string[] = [];
    for (const field of activeFormSchema.fields) {
      const val = formValues[field.id];
      if (!val || (Array.isArray(val) && val.length === 0)) continue;
      const display = Array.isArray(val) ? val.join('、') : val;
      lines.push(`${field.label}：${display}`);
    }
    if (lines.length === 0) return;
    const text = lines.join('\n');
    const skills = selectedSkills.map((s) => ({ id: s.id, name: s.name, icon: s.icon }));
    if (onFormSubmit) {
      onFormSubmit(text, skills);
    }
    exitFormMode();
  };

  const handleFormValueChange = (fieldId: string, value: string | string[]) => {
    setFormValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const toggleMultiSelect = (fieldId: string, option: string) => {
    setFormValues((prev) => {
      const current = (prev[fieldId] as string[]) || [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [fieldId]: next };
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (mentionOpen && filteredSkills.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setMentionIndex((prev) => (prev + 1) % filteredSkills.length); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setMentionIndex((prev) => (prev - 1 + filteredSkills.length) % filteredSkills.length); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); insertSkill(filteredSkills[mentionIndex]); return; }
      if (e.key === 'Escape') { e.preventDefault(); setMentionOpen(false); return; }
    }
    if (e.key === 'Enter' && !e.shiftKey && !composingRef.current) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCompositionStart = useCallback(() => { composingRef.current = true; }, []);
  const handleCompositionEnd = useCallback(() => { composingRef.current = false; }, []);

  const handleTextareaInput = () => {
    const el = textareaRef.current;
    if (el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 200) + 'px'; }
  };

  const placeholder = isSkillMode
    ? '描述你想创建的经验包... 输入 @ 调用已有经验包'
    : '描述你需要解决的问题... 输入 @ 调用经验包';

  const hasFormRequired = activeFormSchema?.fields.some((f) => {
    if (!f.required) return false;
    const val = formValues[f.id];
    return !val || (Array.isArray(val) && val.length === 0);
  });

  const showForm = !!activeFormSchema;

  return (
    <div className="px-8 pb-6 pt-2">
      <div className="max-w-3xl mx-auto">
        <div className="relative flex flex-col bg-[#f5f5f5] rounded-2xl border border-[rgba(0,0,0,0.06)] transition-all duration-200 focus-within:shadow-[0_0_0_2px_rgba(79,207,188,0.25)] focus-within:border-[rgba(79,207,188,0.4)]">

          {/* Mode tags — no longer rendered as separate row; shown inline in textarea area */}

          {/* Active plugin tags */}
          {activePlugins.length > 0 && (
            <div className="flex items-center gap-1.5 px-4 pt-3 flex-wrap">
              {activePlugins.map((pid) => {
                const connector = ALL_CONNECTORS.find((c) => c.id === pid);
                if (!connector) return null;
                return (
                  <span key={pid} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/[0.05] text-dd-text-secondary text-[13px] font-medium">
                    <span className="text-dd-text-tertiary">插件：</span>
                    <span className="w-4 h-4 rounded flex items-center justify-center shrink-0" style={{ backgroundColor: connector.iconBg }}>
                      <Image src={connector.icon} alt={connector.name} width={12} height={12} className="brightness-0 invert" />
                    </span>
                    {connector.name}
                    <button onClick={() => setActivePlugins((prev) => prev.filter((id) => id !== pid))} className="ml-0.5 text-dd-text-tertiary hover:text-dd-text transition-colors">
                      <X size={12} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Selected skill tags + exit button (when in form mode) */}
          {selectedSkills.length > 0 && (
            <div className="flex items-center gap-1.5 px-4 pt-3">
              {showForm && (
                <button
                  onClick={exitFormMode}
                  className="p-1 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors shrink-0"
                  title="退出表单"
                >
                  <ChevronLeft size={16} />
                </button>
              )}
              {selectedSkills.map((skill) => (
                <span key={skill.id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[13px] font-medium ${isSkillMode ? 'bg-black/[0.05] text-dd-text-secondary' : 'bg-dd-accent/10 text-dd-accent-dark'}`}>
                  <span className="text-dd-text-tertiary">经验包：</span>
                  <span>{skill.icon}</span>{skill.name}
                  {!showForm && (
                    <button onClick={() => removeSkill(skill.id)} className={`ml-0.5 transition-colors ${isSkillMode ? 'text-dd-text-tertiary hover:text-dd-text' : 'text-dd-accent-dark/50 hover:text-dd-accent-dark'}`}>
                      <X size={12} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* ===== Form mode ===== */}
          {showForm ? (
            <div className="animate-[form-expand_0.25s_ease-out]">
              {/* Form title */}
              <div className="px-4 pt-2 pb-1">
                <div className="text-[14px] font-medium text-dd-text">{activeFormSchema!.title}</div>
                {activeFormSchema!.description && (
                  <div className="text-[12px] text-dd-text-tertiary mt-0.5">{activeFormSchema!.description}</div>
                )}
              </div>

              {/* Form fields */}
              <div className="px-4 pb-3 flex flex-col gap-3 max-h-[40vh] overflow-y-auto">
                {activeFormSchema!.fields.map((field) => (
                  <div key={field.id}>
                    <label className="text-[12px] font-medium text-dd-text-secondary mb-1.5 block">
                      {field.label}
                      {field.required && <span className="text-red-400 ml-0.5">*</span>}
                    </label>

                    {(field.type === 'text' || field.type === 'number') && (
                      <input
                        type={field.type}
                        value={(formValues[field.id] as string) || ''}
                        onChange={(e) => handleFormValueChange(field.id, e.target.value)}
                        placeholder={field.placeholder}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[rgba(0,0,0,0.08)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
                      />
                    )}

                    {field.type === 'date' && (
                      <input
                        type="date"
                        value={(formValues[field.id] as string) || ''}
                        onChange={(e) => handleFormValueChange(field.id, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[rgba(0,0,0,0.08)] text-[13px] text-dd-text outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
                      />
                    )}

                    {field.type === 'textarea' && (
                      <textarea
                        value={(formValues[field.id] as string) || ''}
                        onChange={(e) => handleFormValueChange(field.id, e.target.value)}
                        placeholder={field.placeholder}
                        rows={2}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[rgba(0,0,0,0.08)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none resize-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
                      />
                    )}

                    {field.type === 'select' && field.options && (
                      <div className="flex flex-wrap gap-1.5">
                        {field.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleFormValueChange(field.id, opt)}
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 border
                              ${formValues[field.id] === opt
                                ? 'bg-dd-accent/10 border-dd-accent/30 text-dd-accent-dark'
                                : 'bg-white border-[rgba(0,0,0,0.08)] text-dd-text-secondary hover:bg-[#f0f0f0]'
                              }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}

                    {field.type === 'multi-select' && field.options && (
                      <div className="flex flex-wrap gap-1.5">
                        {field.options.map((opt) => {
                          const selected = ((formValues[field.id] as string[]) || []).includes(opt);
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleMultiSelect(field.id, opt)}
                              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 border
                                ${selected
                                  ? 'bg-dd-accent/10 border-dd-accent/30 text-dd-accent-dark'
                                  : 'bg-white border-[rgba(0,0,0,0.08)] text-dd-text-secondary hover:bg-[#f0f0f0]'
                                }`}
                            >
                              {selected && (
                                <Check size={10} className="inline mr-1 -mt-0.5" />
                              )}
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Form footer */}
              <div className="flex items-center justify-between px-3 pb-3 pt-1">
                <div />
                <button
                  onClick={handleFormSubmit}
                  disabled={!!hasFormRequired || isLoading}
                  className={`px-5 h-8 rounded-full text-[13px] font-medium transition-all duration-200
                    ${!hasFormRequired && !isLoading
                      ? 'bg-dd-accent text-white hover:bg-dd-accent-hover active:scale-95'
                      : 'bg-dd-border text-dd-text-tertiary cursor-not-allowed'
                    }`}
                >
                  {activeFormSchema!.submitText || '提交'}
                </button>
              </div>
            </div>
          ) : (
            /* ===== Normal text input mode ===== */
            <>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                onCompositionStart={handleCompositionStart}
                onCompositionEnd={handleCompositionEnd}
                onInput={handleTextareaInput}
                placeholder={placeholder}
                rows={2}
                className={`w-full bg-transparent resize-none outline-none text-[14px] text-dd-text leading-6 placeholder:text-dd-text-tertiary max-h-[200px] min-h-[52px] px-4 pb-1 caret-[var(--dd-accent)] ${selectedSkills.length > 0 ? 'pt-2' : 'pt-3'}`}
              />

              {/* @ Mention dropdown */}
              {mentionOpen && filteredSkills.length > 0 && (() => {
                const localFiltered = filteredSkills.filter(s => s.isLocal);
                const cloudFiltered = filteredSkills.filter(s => !s.isLocal);
                let idx = 0;
                const renderMentionItem = (skill: InstalledSkill) => {
                  const curIdx = idx++;
                  return (
                    <button key={skill.id} onClick={() => insertSkill(skill)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors ${curIdx === mentionIndex ? 'bg-dd-accent/8 text-dd-accent-dark' : 'text-dd-text hover:bg-black/[0.03]'}`}
                    >
                      <span className="text-base">{skill.icon}</span>
                      <span className="truncate">{skill.name}</span>
                    </button>
                  );
                };
                return (
                  <div ref={mentionRef} className="absolute bottom-full left-4 mb-2 w-64 bg-white rounded-xl border border-[rgba(0,0,0,0.06)] shadow-[0_4px_20px_rgba(0,0,0,0.1)] py-1.5 z-30 max-h-[240px] overflow-y-auto">
                    {localFiltered.length > 0 && (
                      <>
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-dd-text-tertiary">
                          本地
                        </div>
                        {localFiltered.map(renderMentionItem)}
                      </>
                    )}
                    {cloudFiltered.length > 0 && (
                      <>
                        {localFiltered.length > 0 && <div className="my-1 border-t border-[rgba(0,0,0,0.05)]" />}
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-dd-text-tertiary">
                          云端
                        </div>
                        {cloudFiltered.map(renderMentionItem)}
                      </>
                    )}
                  </div>
                );
              })()}

              {/* Bottom toolbar */}
              <div className="flex items-center justify-between px-3 pb-3 pt-1">
                <div className="flex items-center gap-1">
                  {/* + menu (attachments, plugins, include-ui) */}
                  <div className="relative" ref={plusMenuRef}>
                    <button
                      onClick={() => { setPlusMenuOpen(!plusMenuOpen); }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150
                        ${plusMenuOpen ? 'bg-black/[0.08] text-dd-text' : 'text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04]'}`}
                      title="更多"
                    >
                      <Plus size={18} />
                    </button>
                    {plusMenuOpen && (
                      <div className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-xl border border-[rgba(0,0,0,0.06)] shadow-[0_4px_16px_rgba(0,0,0,0.08)] py-1.5 z-20">
                        <button onClick={() => setPlusMenuOpen(false)} className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-dd-text hover:bg-black/[0.04] transition-colors">
                          <span className="text-dd-text-secondary">
                            <Paperclip size={16} />
                          </span>
                          添加照片和文件
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Plugin: standalone button in skill mode, popup from + menu in chat mode */}
                  <div className="relative" ref={pluginMenuRef}>
                    {isSkillMode && (
                      <button
                        onClick={() => setPluginMenuOpen(!pluginMenuOpen)}
                        className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 transition-all duration-150 text-[13px] font-medium
                          ${pluginMenuOpen || activePlugins.length > 0
                            ? 'bg-dd-accent/8 text-dd-accent-dark'
                            : 'text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04]'
                          }`}
                        title="插件"
                      >
                        <Cable size={16} />
                        插件
                        {activePlugins.length > 0 && (
                          <span className="ml-0.5 w-4 h-4 rounded-full bg-dd-accent text-white text-[10px] flex items-center justify-center leading-none">{activePlugins.length}</span>
                        )}
                      </button>
                    )}
                    {pluginMenuOpen && (
                      <div className="absolute bottom-full left-0 mb-2 w-64 bg-white rounded-xl border border-[rgba(0,0,0,0.06)] shadow-[0_4px_16px_rgba(0,0,0,0.08)] py-1.5 z-20 max-h-[320px] overflow-y-auto">
                        <div className="px-3 py-1.5 text-[11px] font-semibold text-dd-text-tertiary">可用插件</div>
                        {ALL_CONNECTORS.map((connector) => {
                          const isActive = activePlugins.includes(connector.id);
                          return (
                            <button
                              key={connector.id}
                              onClick={() => {
                                setActivePlugins((prev) =>
                                  isActive ? prev.filter((id) => id !== connector.id) : [...prev, connector.id]
                                );
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-[13px] transition-colors ${isActive ? 'bg-dd-accent/8' : 'hover:bg-black/[0.03]'}`}
                            >
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 p-1.5"
                                style={{ backgroundColor: connector.iconBg }}
                              >
                                <Image src={connector.icon} alt={connector.name} width={18} height={18} className="brightness-0 invert" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className={`font-medium truncate ${isActive ? 'text-dd-accent-dark' : 'text-dd-text'}`}>{connector.name}</div>
                                <div className="text-[11px] text-dd-text-tertiary truncate">{connector.description}</div>
                              </div>
                              {isActive && (
                                <Check size={14} className="shrink-0 text-dd-accent" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Include UI toggle (skill mode only) */}
                  {isSkillMode && (
                    <div className="relative group/ui">
                      <button
                        onClick={() => setIncludeUI(!includeUI)}
                        className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 transition-all duration-150 text-[13px] font-medium
                          ${includeUI
                            ? 'bg-dd-accent/8 text-dd-accent-dark'
                            : 'text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04]'
                          }`}
                      >
                        <ListTodo size={16} />
                        交互
                        <div className={`w-7 h-[16px] rounded-full transition-colors duration-200 relative ml-0.5 ${includeUI ? 'bg-dd-accent' : 'bg-black/[0.12]'}`}>
                          <div className={`absolute top-[2px] w-[12px] h-[12px] rounded-full bg-white shadow-sm transition-transform duration-200 ${includeUI ? 'translate-x-[13px]' : 'translate-x-[2px]'}`} />
                        </div>
                      </button>
                      {/* Hover tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-[260px] bg-white rounded-xl border border-[rgba(0,0,0,0.06)] shadow-[0_4px_16px_rgba(0,0,0,0.1)] p-3.5 z-30 opacity-0 pointer-events-none group-hover/ui:opacity-100 group-hover/ui:pointer-events-auto transition-opacity duration-200">
                        <div className="text-[12px] font-medium text-dd-text mb-1.5">包含交互</div>
                        <p className="text-[11px] text-dd-text-secondary leading-4 mb-3">
                          开启后，该经验包将通过表单、按钮等交互方式向用户收集信息，降低使用门槛。
                        </p>
                        {/* Mini mock form example */}
                        <div className="rounded-lg border border-[rgba(0,0,0,0.06)] bg-[#f9f9f9] p-2.5 space-y-2">
                          <div>
                            <div className="text-[9px] text-dd-text-tertiary mb-0.5">目的地</div>
                            <div className="h-5 rounded bg-white border border-[rgba(0,0,0,0.06)] flex items-center px-1.5">
                              <span className="text-[9px] text-dd-text-tertiary">请选择...</span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] text-dd-text-tertiary mb-0.5">出行天数</div>
                            <div className="flex gap-1">
                              <div className="h-5 px-2 rounded bg-dd-accent/10 border border-dd-accent/30 text-[9px] text-dd-accent-dark flex items-center">7 天</div>
                              <div className="h-5 px-2 rounded bg-white border border-[rgba(0,0,0,0.06)] text-[9px] text-dd-text-tertiary flex items-center">14 天</div>
                            </div>
                          </div>
                          <div className="h-5 rounded-full bg-dd-accent flex items-center justify-center">
                            <span className="text-[9px] text-white font-medium">开始生成</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Skills button (standalone, chat mode only) */}
                  {!isSkillMode && <div className="relative" ref={skillMenuRef}>
                    <button
                      onClick={() => setSkillSubmenuOpen(!skillSubmenuOpen)}
                      className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 transition-all duration-150 text-[13px] font-medium
                        ${skillSubmenuOpen || selectedSkills.length > 0
                          ? 'bg-dd-accent/8 text-dd-accent-dark'
                          : 'text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04]'
                        }`}
                      title="选择经验包"
                    >
                      <LayoutGrid size={16} />
                      经验包
                    </button>
                    {skillSubmenuOpen && (() => {
                      const localSkills = installedSkills.filter(s => s.isLocal);
                      const cloudSkills = installedSkills.filter(s => !s.isLocal);
                      const renderItem = (skill: InstalledSkill) => {
                        const isSelected = selectedSkills.some((s) => s.id === skill.id);
                        const hasUI = !!skillFilesCache[skill.id]?.['ui.json'];
                        return (
                          <button key={skill.id}
                            onClick={() => { if (isSelected) { removeSkill(skill.id); } else { handleSkillSelect(skill); setSkillSubmenuOpen(false); } }}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-[13px] transition-colors ${isSelected ? 'bg-dd-accent/8 text-dd-accent-dark' : 'text-dd-text hover:bg-black/[0.03]'}`}
                          >
                            <span className="text-base shrink-0">{skill.icon}</span>
                            <span className="truncate flex-1">{skill.name}</span>
                            {hasUI && !isSelected && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 shrink-0">交互</span>
                            )}
                            {isSelected && (
                              <Check size={14} className="shrink-0 text-dd-accent" />
                            )}
                          </button>
                        );
                      };
                      return (
                        <div className="absolute bottom-full left-0 mb-2 w-56 bg-white rounded-xl border border-[rgba(0,0,0,0.06)] shadow-[0_4px_16px_rgba(0,0,0,0.08)] py-1.5 z-20 max-h-[280px] overflow-y-auto">
                          {installedSkills.length === 0 ? (
                            <div className="px-3.5 py-3 text-[12px] text-dd-text-tertiary text-center">还没有安装经验包</div>
                          ) : (
                            <>
                              {localSkills.length > 0 && (
                                <>
                                  <div className="px-3 py-1.5 text-[11px] font-semibold text-dd-text-tertiary">
                                    本地
                                  </div>
                                  {localSkills.map(renderItem)}
                                </>
                              )}
                              {cloudSkills.length > 0 && (
                                <>
                                  {localSkills.length > 0 && <div className="my-1 border-t border-[rgba(0,0,0,0.05)]" />}
                                  <div className="px-3 py-1.5 text-[11px] font-semibold text-dd-text-tertiary">
                                    云端
                                  </div>
                                  {cloudSkills.map(renderItem)}
                                </>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </div>}
                </div>

                <div className="flex items-center gap-1.5">
                  <button onClick={handleSubmit} disabled={!input.trim() || isLoading}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200
                      ${input.trim() && !isLoading ? 'bg-dd-accent text-white hover:bg-dd-accent-hover active:scale-95' : 'bg-dd-border text-dd-text-tertiary cursor-not-allowed'}`}
                  >
                    <ArrowUp size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
