'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Check, Search, Users } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { SkillDetailModal } from '@/components/SkillDetailModal';

interface SkillExample {
  input: string;
  output: string;
}

interface SkillItem {
  id: string;
  icon: string;
  name: string;
  description: string;
  detail: string;
  examples: SkillExample[];
  author: string;
  isOfficial: boolean;
  version: string;
  files: Record<string, string>;
  prompt: string;
  updatedAt: string;
  installed: boolean;
  isLocal?: boolean;
}

// Generate a stable random usage count from skill id
function getUsageCount(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
  }
  const count = 200 + Math.abs(hash % 9800); // 200 ~ 9999
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function SkillRow({ skill, onClick, onInstall }: { skill: SkillItem; onClick: () => void; onInstall: (e: React.MouseEvent) => void }) {
  return (
    <div
      onClick={onClick}
      className="flex items-center gap-3 px-1 py-3 cursor-pointer rounded-lg hover:bg-black/[0.02] transition-colors"
    >
      <div className="w-10 h-10 rounded-xl bg-[#f5f5f5] flex items-center justify-center text-xl shrink-0">
        {skill.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[14px] font-medium text-dd-text leading-5 truncate">
            {skill.name}
          </span>
          {skill.isOfficial && (
            <svg width="14" height="14" viewBox="0 0 24 24" className="shrink-0">
              <circle cx="12" cy="12" r="11" fill="var(--dd-accent)" />
              <path d="M7 12.5l3 3 7-7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          )}
          {skill.isLocal && (
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-600 leading-none">本地</span>
          )}
          {!skill.isLocal && skill.author === '我' && (
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-dd-accent/10 text-dd-accent-dark leading-none">我的</span>
          )}
        </div>
        <div className="text-[12px] text-dd-text-tertiary leading-4 truncate">
          {skill.description}
        </div>
      </div>
      <div className="shrink-0 ml-2 flex items-center gap-2">
        <span className="flex items-center gap-0.5 text-[11px] text-dd-text-tertiary">
          <Users width={12} height={12} />
          {getUsageCount(skill.id)}
        </span>
        {skill.installed ? (
          <Check width={18} height={18} stroke="var(--dd-accent)" strokeWidth={2.5} />
        ) : (
          <button
            onClick={onInstall}
            className="p-1 rounded-lg text-dd-text-tertiary hover:text-dd-accent hover:bg-dd-accent/5 transition-colors"
          >
            <Plus width={18} height={18} />
          </button>
        )}
      </div>
    </div>
  );
}

function SkillDetailPanel({ skill, onClose, onInstall, onUninstall }: { skill: SkillItem; onClose: () => void; onInstall: () => void; onUninstall: () => void }) {
  const handleTempUse = () => {
    onClose();
    const store = useUIStore.getState();
    store.setPendingSkill({ id: skill.id, name: skill.name, icon: skill.icon });
    if (store.topMode === 'chat') {
      store.setChatSubPage('chat');
    } else {
      store.setSkillSubPage('create');
    }
  };

  return (
    <SkillDetailModal
      skill={skill}
      onClose={onClose}
      onInstall={skill.installed || skill.isLocal ? undefined : onInstall}
      onUninstall={skill.installed && !skill.isLocal ? onUninstall : undefined}
      onTryUse={skill.installed ? undefined : handleTempUse}
    />
  );
}

export function SkillsStorePage() {
  const [allSkills, setAllSkills] = useState<SkillItem[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSkills = useCallback(async () => {
    try {
      const res = await fetch('/api/skills');
      const data = await res.json();
      setAllSkills(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleInstall = async (skillId: string) => {
    await fetch('/api/skills/install', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillId }),
    });
    setAllSkills((prev) =>
      prev.map((s) => (s.id === skillId ? { ...s, installed: true } : s))
    );
    if (selectedSkill?.id === skillId) {
      setSelectedSkill((prev) => prev ? { ...prev, installed: true } : null);
    }
  };

  const handleUninstall = async (skillId: string) => {
    await fetch('/api/skills/install', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skillId }),
    });
    setAllSkills((prev) =>
      prev.map((s) => (s.id === skillId ? { ...s, installed: false } : s))
    );
    if (selectedSkill?.id === skillId) {
      setSelectedSkill((prev) => prev ? { ...prev, installed: false } : null);
    }
  };

  const handleCreateSkill = () => {
    useUIStore.getState().setTopMode('create-skill');
  };

  const sortByOrder = (a: SkillItem, b: SkillItem) => ((a as unknown as { sortOrder?: number }).sortOrder ?? 0) - ((b as unknown as { sortOrder?: number }).sortOrder ?? 0);
  const installedSkills = allSkills.filter((s) => s.installed).sort(sortByOrder);
  const recommendedSkills = allSkills.filter((s) => !s.installed).sort(sortByOrder);

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-8 py-8">
        {/* Top bar */}
        <div className="flex items-center gap-3 mb-8">
          {/* Left: search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dd-text-tertiary" width={14} height={14} />
            <input
              type="text"
              placeholder="搜索经验包"
              className="w-[220px] pl-8 pr-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
            />
          </div>

          <div className="flex-1" />

          {/* Right: new skill */}
          <button
            onClick={handleCreateSkill}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-dd-text text-white text-[13px] font-medium hover:bg-[#333] transition-colors active:scale-[0.98]"
          >
            <Plus width={14} height={14} />
            新经验包
          </button>
        </div>

        {/* Title */}
        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-dd-text mb-1.5">点点经验包</h1>
          <p className="text-[14px] text-dd-text-secondary">
            赋予点点更强大的能力。
            <button className="text-dd-accent hover:text-dd-accent-hover transition-colors ml-0.5">
              了解更多
            </button>
          </p>
        </div>

        {loading ? (
          <>
            {/* Skeleton for installed section */}
            <div className="mb-10">
              <div className="h-4 w-16 bg-black/[0.06] rounded-md mb-3" />
              <div className="border-b border-[rgba(0,0,0,0.06)] mb-3" />
              <div className="grid grid-cols-2 gap-x-12 gap-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-2 animate-pulse">
                    <div className="w-10 h-10 rounded-xl bg-black/[0.04] shrink-0" />
                    <div className="flex-1">
                      <div className="h-3.5 bg-black/[0.06] rounded-md w-[50%] mb-2" />
                      <div className="h-3 bg-black/[0.04] rounded-md w-[80%]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Skeleton for recommended section */}
            <div>
              <div className="h-4 w-12 bg-black/[0.06] rounded-md mb-3" />
              <div className="border-b border-[rgba(0,0,0,0.06)] mb-3" />
              <div className="grid grid-cols-2 gap-x-12 gap-y-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex items-center gap-3 py-2 animate-pulse">
                    <div className="w-10 h-10 rounded-xl bg-black/[0.04] shrink-0" />
                    <div className="flex-1">
                      <div className="h-3.5 bg-black/[0.06] rounded-md w-[45%] mb-2" />
                      <div className="h-3 bg-black/[0.04] rounded-md w-[70%]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Installed */}
            {installedSkills.length > 0 && (
              <div className="mb-10">
                <div className="text-[13px] font-semibold text-dd-text-secondary mb-3 pb-2 border-b border-[rgba(0,0,0,0.06)]">
                  已安装
                </div>
                <div className="grid grid-cols-2 gap-x-12 gap-y-0">
                  {installedSkills.map((skill) => (
                    <SkillRow
                      key={skill.id}
                      skill={skill}
                      onClick={() => setSelectedSkill(skill)}
                      onInstall={(e) => { e.stopPropagation(); }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Recommended */}
            {recommendedSkills.length > 0 && (
              <div>
                <div className="text-[13px] font-semibold text-dd-text-secondary mb-3 pb-2 border-b border-[rgba(0,0,0,0.06)]">
                  推荐
                </div>
                <div className="grid grid-cols-2 gap-x-12 gap-y-0">
                  {recommendedSkills.map((skill) => (
                    <SkillRow
                      key={skill.id}
                      skill={skill}
                      onClick={() => setSelectedSkill(skill)}
                      onInstall={(e) => { e.stopPropagation(); handleInstall(skill.id); }}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail panel */}
      {selectedSkill && (
        <SkillDetailPanel
          skill={selectedSkill}
          onClose={() => setSelectedSkill(null)}
          onInstall={() => handleInstall(selectedSkill.id)}
          onUninstall={() => handleUninstall(selectedSkill.id)}
        />
      )}
    </div>
  );
}
