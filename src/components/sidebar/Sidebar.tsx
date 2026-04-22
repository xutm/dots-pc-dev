'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { PanelLeftOpen, PanelLeftClose, SquarePen, Search, Settings } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useChatStore } from '@/store/chatStore';
import { ConversationList } from './ConversationList';
import { TopTabSwitcher } from '@/components/TopTabSwitcher';
import { SettingsPanel } from './SettingsPanel';

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, chatSubPage, setChatSubPage } = useUIStore();
  const { setActiveConversation, setMessages } = useChatStore();
  const { data: session } = useSession();
  const [logoHovered, setLogoHovered] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const collapsed = sidebarCollapsed;

  const handleNewChat = () => {
    setActiveConversation(null);
    setMessages([]);
    setChatSubPage('chat');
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

      <div className="mx-[10px] my-2 h-px bg-black/[0.06]" />

      {/* Actions */}
      <div className="flex flex-col gap-1 px-[10px] pt-1 pb-2">
        <button
          onClick={handleNewChat}
          className="flex items-center gap-2 h-9 px-[7px] rounded-xl text-sm font-medium text-dd-text hover:bg-black/[0.04] transition-all duration-200 active:scale-[0.98]"
          title="新建对话"
        >
          <SquarePen size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>新建对话</span>
        </button>

        <button
          onClick={() => setChatSubPage(chatSubPage === 'skills-store' ? 'chat' : 'skills-store')}
          className={`flex items-center gap-2 h-9 px-[7px] rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.98]
            ${chatSubPage === 'skills-store'
              ? 'bg-dd-accent-light text-dd-accent-dark'
              : 'text-dd-text hover:bg-black/[0.04]'
            }`}
          title="发现经验包"
        >
          <Search size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>发现经验包</span>
        </button>
      </div>

      {/* Conversation history */}
      <div className={`flex-1 overflow-y-auto px-[10px] pb-4 transition-opacity duration-200 ${collapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <div className="text-[11px] font-semibold text-dd-text-tertiary uppercase tracking-[1.5px] px-2 mb-2 mt-1 whitespace-nowrap">
          对话
        </div>
        <ConversationList />
      </div>

      {/* Bottom: User profile / Settings */}
      <div className="relative border-t border-dd-border px-[10px] py-3">
        <button
          onClick={() => setSettingsOpen(true)}
          className="flex items-center gap-2.5 h-10 px-[7px] w-full rounded-xl text-sm hover:bg-black/[0.04] transition-colors duration-200"
          title="设置"
        >
          <img
            src="/my-notion-face-portrait.PNG"
            alt="里光"
            className="w-7 h-7 rounded-full shrink-0 object-cover"
          />
          <div className={`flex-1 min-w-0 text-left transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`}>
            <div className="text-[13px] font-medium text-dd-text truncate leading-4">里光</div>
          </div>
          <Settings size={14} className={`shrink-0 text-dd-text-tertiary transition-opacity duration-200 ${collapsed ? 'opacity-0' : 'opacity-100'}`} />
        </button>
      </div>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        sidebarWidth={collapsed ? 52 : 248}
        userEmail={session?.user?.email || undefined}
      />
    </aside>
  );
}
