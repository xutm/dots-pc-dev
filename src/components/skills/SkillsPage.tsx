'use client';

import { useState, useEffect, useCallback } from 'react';
import { Play, Trash2, Pencil, ChevronLeft, File } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useChatStore } from '@/store/chatStore';
import { SkillDetailContent } from '@/components/skills/SkillDetailContent';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type SkillStatus = 'draft' | 'reviewing' | 'published' | 'offline';

const STATUS_CONFIG: Record<SkillStatus, { label: string; color: string; bg: string }> = {
  draft:     { label: '待发布', color: 'text-amber-600',  bg: 'bg-amber-500/10' },
  reviewing: { label: '审核中', color: 'text-blue-600',   bg: 'bg-blue-500/10' },
  published: { label: '已上线', color: 'text-green-600',  bg: 'bg-green-500/10' },
  offline:   { label: '已下线', color: 'text-dd-text-tertiary', bg: 'bg-black/[0.04]' },
};

interface SkillItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  detail: string;
  author: string;
  isOfficial: boolean;
  version: string;
  files: Record<string, string>;
  examples: { input: string; output: string }[];
  installed: boolean;
  status: SkillStatus;
  isLocal?: boolean;
}

export function SkillsPage() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [selectedFile, setSelectedFile] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { setActiveConversation } = useChatStore();

  const fetchSkills = useCallback(async () => {
    try {
      const res = await fetch('/api/skills');
      const data: SkillItem[] = await res.json();
      const userSkills = data.filter((s: SkillItem) => (s.author === '我' || s.isLocal) && s.installed);
      setSkills(userSkills);
      if (userSkills.length > 0 && !selectedSkill) {
        setSelectedSkill(userSkills[0]);
      }
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleSelectSkill = (skill: SkillItem) => {
    setSelectedSkill(skill);
    setEditMode(false);
    setSelectedFile('');
  };

  const handleEnterEdit = () => {
    if (!selectedSkill) return;
    const fileNames = Object.keys(selectedSkill.files || {});
    setSelectedFile(fileNames[0] || '');
    setEditMode(true);
  };

  const handleDelete = async (skillId: string) => {
    setDeleting(true);
    try {
      await fetch('/api/skills/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId }),
      });
      setSkills((prev) => prev.filter((s) => s.id !== skillId));
      if (selectedSkill?.id === skillId) {
        setSelectedSkill(null);
        setEditMode(false);
      }
    } catch {}
    setDeleting(false);
    setConfirmDeleteId(null);
  };

  const handleTrySkill = (skill: SkillItem) => {
    setActiveConversation(null);
    useUIStore.getState().setPendingSkill({
      id: skill.id,
      name: skill.name,
      icon: skill.icon,
    });
    useUIStore.getState().setTopMode('chat');
  };

  return (
    <div className="flex h-full">
      {/* Left: skill list */}
      <div className="w-[260px] border-r border-dd-border bg-white flex flex-col shrink-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-dd-border">
          <span className="text-sm font-semibold text-dd-text">我的经验包</span>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {loading ? (
            <div className="px-4 py-8 text-center text-[13px] text-dd-text-tertiary">加载中...</div>
          ) : skills.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13px] text-dd-text-tertiary">
              还没有自创经验包
            </div>
          ) : (
            skills.map((skill) => {
              const st = skill.isLocal
                ? { label: '本地', color: 'text-blue-600', bg: 'bg-blue-500/10' }
                : (STATUS_CONFIG[skill.status] || STATUS_CONFIG.draft);
              return (
                <button
                  key={skill.id}
                  onClick={() => handleSelectSkill(skill)}
                  className={`w-full flex items-center gap-2 px-4 py-2.5 text-left text-[13px] transition-colors duration-150
                    ${selectedSkill?.id === skill.id
                      ? 'text-dd-accent-dark font-medium bg-dd-accent-light'
                      : 'text-dd-text hover:bg-black/[0.04]'
                    }`}
                >
                  <span className="text-sm shrink-0">{skill.icon}</span>
                  <span className="truncate flex-1">{skill.name}</span>
                  <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium leading-none ${st.color} ${st.bg}`}>
                    {st.label}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: detail or edit */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {!selectedSkill ? (
          <div className="flex-1 flex items-center justify-center text-dd-text-tertiary text-sm">
            选择一个经验包查看详情
          </div>
        ) : editMode ? (
          /* ===== Edit mode: file tree + file content ===== */
          <>
            <div className="flex items-center gap-2 px-6 py-4 border-b border-dd-border">
              <button
                onClick={() => setEditMode(false)}
                className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
                title="退出编辑"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm font-semibold text-dd-text">{selectedSkill.icon} {selectedSkill.name}</span>
              <span className="text-[12px] text-dd-text-tertiary">· 编辑文件</span>
            </div>

            <div className="flex flex-1 min-h-0">
              {/* File tree */}
              <div className="w-[200px] border-r border-dd-border bg-[#fafafa] flex flex-col shrink-0 overflow-y-auto py-2">
                {Object.keys(selectedSkill.files || {}).map((fileName) => (
                  <button
                    key={fileName}
                    onClick={() => setSelectedFile(fileName)}
                    className={`w-full flex items-center gap-1.5 px-4 py-2 text-left text-[12px] transition-colors duration-150
                      ${selectedFile === fileName
                        ? 'text-dd-accent-dark bg-dd-accent-light/50 font-medium'
                        : 'text-dd-text-secondary hover:text-dd-text hover:bg-black/[0.04]'
                      }`}
                  >
                    <File width={12} height={12} strokeWidth={1.5} className="shrink-0" />
                    <span className="truncate">{fileName}</span>
                  </button>
                ))}
              </div>

              {/* File content */}
              <div className="flex-1 overflow-auto px-6 py-5">
                {selectedFile && selectedSkill.files?.[selectedFile] ? (
                  <div className="rounded-2xl border border-dd-border bg-[#fafafa] overflow-hidden">
                    <div className="flex items-center px-4 py-2.5 border-b border-dd-border bg-white">
                      <span className="text-[12px] font-medium text-dd-text-secondary">{selectedFile}</span>
                    </div>
                    <div className="px-6 py-5">
                      <pre className="text-[13px] leading-6 text-dd-text whitespace-pre-wrap break-words font-[var(--dd-font)]">
                        {selectedSkill.files[selectedFile]}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-dd-text-tertiary text-sm">
                    选择一个文件查看内容
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          /* ===== Detail mode: shared skill detail component ===== */
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[640px] mx-auto py-8 px-6">
              <SkillDetailContent
                skill={selectedSkill}
                thirdMeta={{
                  label: '状态',
                  value: (() => { const st = STATUS_CONFIG[selectedSkill.status] || STATUS_CONFIG.draft; return (
                    <span className={st.color}>{st.label}</span>
                  ); })(),
                }}
                extraBadges={
                  (() => { const st = STATUS_CONFIG[selectedSkill.status] || STATUS_CONFIG.draft; return (
                    <span className={`shrink-0 px-1.5 py-0.5 rounded text-[11px] font-medium leading-none ${st.color} ${st.bg}`}>
                      {st.label}
                    </span>
                  ); })()
                }
                actions={
                  <>
                    <button
                      onClick={handleEnterEdit}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:bg-black/[0.02] transition-all active:scale-[0.98]"
                    >
                      <Pencil width={14} height={14} />
                      编辑
                    </button>
                    <button
                      onClick={() => handleTrySkill(selectedSkill)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium bg-dd-accent text-white hover:bg-dd-accent-hover transition-all active:scale-[0.98]"
                    >
                      <Play width={14} height={14} />
                      试用
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(selectedSkill.id)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all active:scale-[0.98]"
                    >
                      <Trash2 width={14} height={14} />
                      删除
                    </button>
                  </>
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* Global confirm dialog for delete */}
      {confirmDeleteId && (
        <ConfirmDialog
          title="确定要删除此经验包吗？"
          description="经验包及相关对话删除后无法恢复"
          confirmText="删除"
          confirmLoading={deleting}
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  );
}
