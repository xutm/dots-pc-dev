'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { PanelLeftOpen, PanelLeftClose, SquarePen, Cable, X, Settings } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useChatStore } from '@/store/chatStore';
import { TopTabSwitcher } from '@/components/TopTabSwitcher';
import { SettingsPanel } from './SettingsPanel';

interface SidebarSkill {
  id: string;
  name: string;
  icon: string;
  conversationId: string | null;
  createdAt: string;
}

function SkeletonItem() {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl animate-pulse">
      <div className="flex-1 min-w-0">
        <div className="h-[13px] bg-black/[0.06] rounded-md w-[60%]" />
      </div>
    </div>
  );
}

export function SkillSidebar() {
  const { sidebarCollapsed, toggleSidebar, skillSubPage, setSkillSubPage, testingSkill, setTestingSkill, skillListVersion, creatingSkillName } = useUIStore();
  const {
    activeSkillConversationId,
    loadingConversationId,
    setActiveSkillConversation,
    setLoadingConversationId,
  } = useChatStore();
  const [logoHovered, setLogoHovered] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skills, setSkills] = useState<SidebarSkill[]>([]);
  const [skillsLoaded, setSkillsLoaded] = useState(false);
  const collapsed = sidebarCollapsed;

  const fetchSkills = useCallback(async () => {
    try {
      const res = await fetch('/api/skills');
      const data = await res.json();
      const userSkills: SidebarSkill[] = data
        .filter((s: { author: string; installed: boolean; id: string }) => s.author === '我' && s.installed && !s.id.startsWith('draft-'))
        .map((s: { id: string; name: string; icon: string; conversationId: string | null; createdAt: string }) => ({
          id: s.id,
          name: s.name,
          icon: s.icon,
          conversationId: s.conversationId,
          createdAt: s.createdAt,
        }))
        .sort((a: SidebarSkill, b: SidebarSkill) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setSkills(userSkills);
    } catch {} finally {
      setSkillsLoaded(true);
    }
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  // Refresh skills list when returning to create page or when a draft skill is created
  useEffect(() => {
    if (skillSubPage === 'create' && skillsLoaded) {
      fetchSkills();
    }
  }, [skillSubPage, skillsLoaded, fetchSkills]);

  useEffect(() => {
    if (skillListVersion > 0) {
      fetchSkills();
    }
  }, [skillListVersion, fetchSkills]);

  const handleNewSkillChat = () => {
    setActiveSkillConversation(null);
    setTestingSkill(null);
    useUIStore.getState().setCreatedSkill(null);
    setSkillSubPage('create');
  };

  const handleSelectSkill = async (skill: SidebarSkill) => {
    if (loadingConversationId) return;

    setTestingSkill({ id: skill.id, name: skill.name, icon: skill.icon });
    useUIStore.getState().setCreatedSkill({ id: skill.id, name: skill.name, icon: skill.icon });
    setSkillSubPage('create');

    if (skill.conversationId) {
      setActiveSkillConversation(skill.conversationId);
      setLoadingConversationId(skill.conversationId);
      try {
        await useChatStore.getState().loadMessages(skill.conversationId);
      } finally {
        setLoadingConversationId(null);
      }
    }
    // If no conversationId, don't touch the left panel — keep current conversation
  };

  return (
    <aside
      className={`
        flex flex-col h-full border-r border-dd-border
        bg-[#f9f9f9] shrink-0 overflow-hidden
        transition-[width] duration-200 ease-in-out
        ${collapsed ? 'w-[52px]' : 'w-[248px]'}
      `}
    >
      {/* Top: Logo / toggle */}
      <div className="flex items-center justify-between pt-4 pb-2 px-[10px] min-h-[52px]">
        <button
          onClick={toggleSidebar}
          onMouseEnter={() => setLogoHovered(true)}
          onMouseLeave={() => setLogoHovered(false)}
          className="relative flex items-center gap-2.5 p-[3px] rounded-lg hover:bg-black/[0.04] transition-colors duration-150"
        >
          <div className="relative w-7 h-7 shrink-0">
            <Image
              src="/dots.svg"
              alt="点点"
              width={28}
              height={28}
              className={`transition-opacity duration-150 ${collapsed && logoHovered ? 'opacity-0' : 'opacity-100'}`}
            />
            <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-150 ${collapsed && logoHovered ? 'opacity-100' : 'opacity-0'}`}>
              <PanelLeftOpen size={18} className="text-dd-text-secondary" />
            </div>
          </div>
          <span className={`text-[15px] font-semibold text-dd-text whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
            点点
          </span>
        </button>

        <button
          onClick={toggleSidebar}
          className={`p-1.5 shrink-0 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-all duration-200 ${collapsed ? 'opacity-0 w-0 p-0 overflow-hidden' : 'opacity-100'}`}
          title="收起侧边栏"
          tabIndex={collapsed ? -1 : 0}
        >
          <PanelLeftClose size={16} />
        </button>
      </div>

      {/* Mode switcher */}
      <TopTabSwitcher collapsed={collapsed} />

      <div className="mx-[10px] my-2 border-t border-dd-border" />

      {/* Navigation */}
      <div className="flex flex-col gap-1 px-[10px] pt-1 pb-2">
        <button
          onClick={handleNewSkillChat}
          className="flex items-center gap-2 h-9 px-[7px] rounded-xl text-sm font-medium text-dd-text hover:bg-black/[0.04] transition-all duration-200 active:scale-[0.98]"
          title="新建经验包"
        >
          <SquarePen size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>新建经验包</span>
        </button>

        <button
          onClick={() => setSkillSubPage('my-plugins')}
          className={`flex items-center gap-2 h-9 px-[7px] rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.98]
            ${skillSubPage === 'my-plugins'
              ? 'bg-dd-accent-light text-dd-accent-dark'
              : 'text-dd-text hover:bg-black/[0.04]'
            }`}
          title="我的插件"
        >
          <Cable size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>我的插件</span>
        </button>
      </div>

      {/* Skills list */}
      <div className={`flex-1 overflow-y-auto px-[10px] pb-4 transition-opacity duration-200 ${collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="text-[11px] font-semibold text-dd-text-tertiary uppercase tracking-[1.5px] px-2 mb-2 mt-1 whitespace-nowrap">
          我的经验包
        </div>

        {!skillsLoaded ? (
          <div className="flex flex-col gap-0.5">
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
          </div>
        ) : skills.length === 0 && !creatingSkillName ? (
          <div className="px-2 py-8 text-center text-xs text-dd-text-tertiary whitespace-nowrap">
            还没有经验包
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {/* Loading placeholder while AI is creating the skill */}
            {creatingSkillName && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl pointer-events-none">
                <div className="w-3.5 h-3.5 shrink-0 border-[1.5px] border-dd-text-tertiary/40 border-t-dd-text-secondary rounded-full animate-spin" />
                <div className="text-[13px] font-medium truncate leading-5 text-dd-text-secondary">
                  {creatingSkillName}
                </div>
              </div>
            )}
            {skills.map((skill) => {
              const isActive = skillSubPage === 'create' && testingSkill?.id === skill.id;
              const isLoading = !!skill.conversationId && skill.conversationId === loadingConversationId;

              return (
                <div
                  key={skill.id}
                  onClick={() => handleSelectSkill(skill)}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200
                    ${isActive
                      ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
                      : 'hover:bg-black/[0.04]'
                    }
                    ${isLoading ? 'pointer-events-none' : ''}
                    `}
                >
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    {isLoading ? (
                      <div className="w-3.5 h-3.5 shrink-0 border-[1.5px] border-dd-text-tertiary/40 border-t-dd-text-secondary rounded-full animate-spin" />
                    ) : (
                      <span className="text-sm shrink-0">{skill.icon}</span>
                    )}
                    <div className={`text-[13px] font-medium truncate leading-5 ${isLoading ? 'text-dd-text-secondary' : 'text-dd-text'}`}>
                      {skill.name}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom: Settings */}
      <div className="border-t border-dd-border px-[10px] py-3">
        <button
          onClick={() => setSettingsOpen(true)}
          className="flex items-center gap-2 h-9 px-[7px] w-full rounded-xl text-sm text-dd-text-secondary hover:bg-black/[0.04] transition-colors duration-200"
          title="设置"
        >
          <Settings size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>设置</span>
        </button>
      </div>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        sidebarWidth={collapsed ? 52 : 248}
      />
    </aside>
  );
}
