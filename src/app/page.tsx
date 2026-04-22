'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, MoreHorizontal, Trash2, File } from 'lucide-react';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { SkillSidebar } from '@/components/sidebar/SkillSidebar';
import { ChatPage } from '@/components/chat/ChatPage';
import { TestChatPage } from '@/components/chat/TestChatPage';
import { SourcesSidebar } from '@/components/chat/SourcesSidebar';
import { SkillsStorePage } from '@/components/skills/SkillsStorePage';
import { ConnectorsView } from '@/components/skills/ConnectorsView';
import { AdminPage } from '@/components/admin/AdminPage';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { SkillDetailContent } from '@/components/skills/SkillDetailContent';
import { useUIStore, type TestingSkill } from '@/store/uiStore';

/* ── Skill header + detail page (renders above left ChatPage in split mode) ── */
function SkillTestHeader({ skill, showDetail, setShowDetail }: {
  skill: TestingSkill;
  showDetail: boolean;
  setShowDetail: (v: boolean) => void;
}) {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  const [skillDetail, setSkillDetail] = useState<{
    description: string; detail: string; version: string; author: string;
    isOfficial: boolean; status: string; files: Record<string, string>;
    examples: { input: string; output: string }[]; installed: boolean;
  } | null>(null);

  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then((data) => {
        const found = data.find((s: { id: string }) => s.id === skill.id);
        if (found) {
          let files: Record<string, string> = {};
          try { files = typeof found.files === 'string' ? JSON.parse(found.files) : found.files; } catch {}
          const examples = typeof found.examples === 'string' ? JSON.parse(found.examples) : found.examples;
          setSkillDetail({
            description: found.description, detail: found.detail, version: found.version,
            author: found.author, isOfficial: found.isOfficial, status: found.status || 'draft',
            files, examples: examples || [], installed: found.installed,
          });
        }
      })
      .catch(() => {});
  }, [skill.id]);

  useEffect(() => {
    if (!showMoreMenu) return;
    const handler = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) setShowMoreMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showMoreMenu]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await fetch('/api/skills/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId: skill.id }),
      });
      useUIStore.getState().setTestingSkill(null);
      useUIStore.getState().setCreatedSkill(null);
      useUIStore.getState().bumpSkillListVersion();
    } catch {}
    setDeleting(false);
    setConfirmDelete(false);
  };

  const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    draft:     { label: '待发布', color: 'text-amber-600',  bg: 'bg-amber-500/10' },
    reviewing: { label: '审核中', color: 'text-blue-600',   bg: 'bg-blue-500/10' },
    published: { label: '已上线', color: 'text-green-600',  bg: 'bg-green-500/10' },
    offline:   { label: '已下线', color: 'text-dd-text-tertiary', bg: 'bg-black/[0.04]' },
  };
  const st = skillDetail ? (STATUS_CONFIG[skillDetail.status] || STATUS_CONFIG.draft) : null;

  return (
    <>
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-dd-border bg-[#fafafa] shrink-0">
        <div className="flex items-center gap-2">
          {showDetail && (
            <button
              onClick={() => setShowDetail(false)}
              className="p-1 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <span className="text-base">{skill.icon}</span>
          <span className="text-[13px] font-semibold text-dd-text">{skill.name}</span>
          {st && (
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium leading-none ${st.color} ${st.bg}`}>
              {st.label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!showDetail && (
            <button
              onClick={() => setShowDetail(true)}
              className="px-4 py-1.5 rounded-lg text-[13px] font-medium border border-[rgba(0,0,0,0.12)] text-dd-text-secondary hover:bg-black/[0.02] transition-all active:scale-[0.98]"
            >
              查看详情
            </button>
          )}
          <button
            className="px-4 py-1.5 rounded-lg text-[13px] font-medium bg-dd-accent text-white hover:bg-dd-accent-hover transition-all active:scale-[0.98]"
          >
            发布
          </button>
          <div className="relative" ref={moreMenuRef}>
            <button
              onClick={() => setShowMoreMenu((v) => !v)}
              className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
              title="更多"
            >
              <MoreHorizontal size={16} />
            </button>
            {showMoreMenu && (
              <div className="absolute right-0 top-full mt-1 w-[140px] bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.1)] border border-dd-border py-1 z-50">
                <button
                  onClick={() => { setShowMoreMenu(false); setConfirmDelete(true); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={14} />
                  删除
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="确定要删除此经验包吗？"
          description="经验包及相关对话删除后无法恢复"
          confirmText="删除"
          confirmLoading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}

/* ── Skill detail full page (info + file browser) ── */
function SkillDetailPage({ skill }: { skill: TestingSkill }) {
  const [detail, setDetail] = useState<{
    description: string; detail: string; version: string; author: string;
    isOfficial: boolean; files: Record<string, string>;
    examples: { input: string; output: string }[];
  } | null>(null);
  const [selectedFile, setSelectedFile] = useState('');

  useEffect(() => {
    fetch('/api/skills')
      .then((r) => r.json())
      .then((data) => {
        const found = data.find((s: { id: string }) => s.id === skill.id);
        if (found) {
          let files: Record<string, string> = {};
          try { files = typeof found.files === 'string' ? JSON.parse(found.files) : found.files; } catch {}
          const examples = typeof found.examples === 'string' ? JSON.parse(found.examples) : found.examples;
          setDetail({
            description: found.description, detail: found.detail, version: found.version,
            author: found.author, isOfficial: found.isOfficial, files, examples: examples || [],
          });
          const fileNames = Object.keys(files);
          if (fileNames.length > 0) setSelectedFile(fileNames[0]);
        }
      })
      .catch(() => {});
  }, [skill.id]);

  if (!detail) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[800px] mx-auto px-8 py-6 animate-pulse">
          {/* Header skeleton */}
          <div className="flex items-start gap-3.5 mb-6">
            <div className="w-12 h-12 rounded-xl bg-black/[0.06]" />
            <div className="flex-1">
              <div className="h-5 w-[40%] bg-black/[0.06] rounded-md mb-2" />
              <div className="h-3.5 w-[65%] bg-black/[0.06] rounded-md" />
            </div>
          </div>
          {/* Meta cards skeleton */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col items-center py-4 rounded-xl bg-[#f5f5f5]">
                <div className="h-4 w-10 bg-black/[0.06] rounded-md mb-1.5" />
                <div className="h-3 w-8 bg-black/[0.06] rounded-md" />
              </div>
            ))}
          </div>
          {/* Detail text skeleton */}
          <div className="mb-6 flex flex-col gap-2">
            <div className="h-3.5 w-full bg-black/[0.06] rounded-md" />
            <div className="h-3.5 w-[85%] bg-black/[0.06] rounded-md" />
            <div className="h-3.5 w-[60%] bg-black/[0.06] rounded-md" />
          </div>
          {/* File browser skeleton */}
          <div className="h-3.5 w-12 bg-black/[0.06] rounded-md mb-3" />
          <div className="rounded-xl border border-dd-border overflow-hidden" style={{ height: 300 }}>
            <div className="flex h-full">
              <div className="w-[160px] shrink-0 border-r border-dd-border bg-[#fafafa] py-3 px-3.5 flex flex-col gap-2">
                <div className="h-3.5 w-[80%] bg-black/[0.06] rounded-md" />
                <div className="h-3.5 w-[60%] bg-black/[0.06] rounded-md" />
                <div className="h-3.5 w-[70%] bg-black/[0.06] rounded-md" />
              </div>
              <div className="flex-1 p-5 flex flex-col gap-2">
                <div className="h-3 w-20 bg-black/[0.06] rounded-md mb-2" />
                <div className="h-3.5 w-full bg-black/[0.06] rounded-md" />
                <div className="h-3.5 w-[90%] bg-black/[0.06] rounded-md" />
                <div className="h-3.5 w-[75%] bg-black/[0.06] rounded-md" />
                <div className="h-3.5 w-[85%] bg-black/[0.06] rounded-md" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const fileNames = Object.keys(detail.files);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[800px] mx-auto px-8 py-6">
          {/* Skill info — reuse SkillDetailContent, hide files section */}
          <SkillDetailContent
            skill={{
              icon: skill.icon, name: skill.name,
              description: detail.description, detail: detail.detail,
              version: detail.version, author: detail.author,
              isOfficial: detail.isOfficial, files: detail.files,
              examples: detail.examples,
            }}
            hideFiles
          />

          {/* File browser */}
          {fileNames.length > 0 && (
            <div className="mt-2">
              <div className="text-[12px] font-semibold text-dd-text-secondary mb-3">文件</div>
              <div className="rounded-xl border border-dd-border overflow-hidden">
                <div className="flex h-full">
                  {/* File tree */}
                  <div className="w-[160px] shrink-0 border-r border-dd-border bg-[#fafafa] overflow-y-auto py-1.5">
                    {fileNames.map((name) => (
                      <button
                        key={name}
                        onClick={() => setSelectedFile(name)}
                        className={`w-full flex items-center gap-1.5 px-3.5 py-2 text-left text-[12px] transition-colors
                          ${selectedFile === name
                            ? 'text-dd-accent-dark bg-dd-accent-light/50 font-medium'
                            : 'text-dd-text-secondary hover:text-dd-text hover:bg-black/[0.04]'
                          }`}
                      >
                        <File width={12} height={12} strokeWidth={1.5} className="shrink-0" />
                        <span className="truncate">{name}</span>
                      </button>
                    ))}
                  </div>

                  {/* File content */}
                  <div className="flex-1 overflow-auto bg-white">
                    {selectedFile && detail.files[selectedFile] ? (
                      <div className="px-5 py-4">
                        <div className="text-[11px] font-medium text-dd-text-tertiary mb-2 flex items-center gap-1.5">
                          <File width={11} height={11} strokeWidth={1.5} />
                          {selectedFile}
                        </div>
                        <pre className="text-[13px] leading-6 text-dd-text whitespace-pre-wrap break-words font-[var(--dd-font)]">
                          {detail.files[selectedFile]}
                        </pre>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full text-dd-text-tertiary text-[13px]">
                        选择文件查看内容
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { topMode, chatSubPage, skillSubPage, testingSkill, createdSkill } = useUIStore();
  const [showSkillDetail, setShowSkillDetail] = useState(false);

  // Keep a ref to the last testingSkill so TestChatPage stays mounted during exit animation
  const lastTestingSkillRef = useRef(testingSkill);
  if (testingSkill) lastTestingSkillRef.current = testingSkill;
  const displaySkill = testingSkill || lastTestingSkillRef.current;

  // Track animation state: show right panel with transition
  const [rightVisible, setRightVisible] = useState(!!testingSkill);

  useEffect(() => {
    if (testingSkill) {
      requestAnimationFrame(() => setRightVisible(true));
    } else {
      setRightVisible(false);
    }
    setShowSkillDetail(false);
  }, [testingSkill]);

  const handleTransitionEnd = () => {
    if (!testingSkill && !rightVisible) {
      lastTestingSkillRef.current = null;
    }
  };

  const renderContent = () => {
    if (topMode === 'chat') {
      if (chatSubPage === 'skills-store') return <SkillsStorePage />;
      return <ChatPage key="chat" />;
    }
    if (skillSubPage === 'skills-store') return <SkillsStorePage />;
    if (skillSubPage === 'my-plugins') return <ConnectorsView />;

    const headerSkill = testingSkill || createdSkill;

    // Create-skill mode: always render left panel, animate right panel
    return (
      <div className="flex h-full">
        <div className="flex-1 min-w-0 flex flex-col transition-all duration-300 ease-in-out">
          {headerSkill && (
            <SkillTestHeader
              skill={headerSkill}
              showDetail={showSkillDetail}
              setShowDetail={setShowSkillDetail}
            />
          )}
          <div className="flex-1 min-h-0 overflow-hidden">
            {showSkillDetail && headerSkill ? (
              <SkillDetailPage skill={headerSkill} />
            ) : (
              <ChatPage key="skill" isSkillMode />
            )}
          </div>
        </div>
        <div
          className="overflow-hidden transition-all duration-300 ease-in-out"
          style={{ width: (rightVisible && !showSkillDetail) ? '60%' : 0, flexShrink: 0 }}
          onTransitionEnd={handleTransitionEnd}
        >
          {displaySkill && (
            <div className="h-full min-w-0">
              <TestChatPage key={displaySkill.id} skill={displaySkill} />
            </div>
          )}
        </div>
      </div>
    );
  };

  // Admin mode: full-page, no user sidebar
  if (topMode === 'admin') {
    return (
      <div className="flex h-screen overflow-hidden">
        <AdminPage />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar with crossfade */}
      <div className="relative shrink-0 h-full">
        <div
          className={`h-full transition-opacity duration-300 ease-in-out ${
            topMode === 'create-skill' ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <Sidebar />
        </div>
        <div
          className={`absolute inset-0 transition-opacity duration-300 ease-in-out ${
            topMode === 'create-skill' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <SkillSidebar />
        </div>
      </div>

      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-hidden">
          {renderContent()}
        </div>
      </main>

      {/* Sources sidebar - right side */}
      <SourcesSidebar />
    </div>
  );
}
