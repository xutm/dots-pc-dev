'use client';

import { MessageSquare, Wrench } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

interface Props {
  collapsed?: boolean;
}

export function TopTabSwitcher({ collapsed = false }: Props) {
  const { topMode, setTopMode } = useUIStore();
  const isSkill = topMode === 'create-skill';

  return (
    <div className={`pt-3 pb-1 transition-all duration-200 ${collapsed ? 'px-[6px]' : 'px-[10px]'}`}>
      <div className="relative flex flex-col gap-0.5 bg-black/[0.04] rounded-xl p-1 overflow-hidden">
        {/* Sliding indicator */}
        <div
          className={`absolute left-1 right-1 h-9 bg-white rounded-[10px] shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-all duration-300 ease-in-out`}
          style={{
            transform: isSkill ? 'translateY(calc(100% + 2px))' : 'translateY(0)',
          }}
        />

        {/* 聊天 */}
        <button
          onClick={() => setTopMode('chat')}
          className={`relative z-10 flex items-center justify-center h-9 rounded-[10px] text-sm font-medium transition-all duration-300 active:scale-[0.98]
            ${collapsed ? 'px-0' : 'gap-2 px-2 justify-start'}
            ${!isSkill ? 'text-dd-text' : 'text-dd-text-secondary'}`}
          title="聊天"
        >
          <MessageSquare size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-all duration-200 ${collapsed ? 'w-0 opacity-0 overflow-hidden' : 'opacity-100'}`}>
            聊天
          </span>
        </button>

        {/* 创作经验包 */}
        <button
          onClick={() => setTopMode('create-skill')}
          className={`relative z-10 flex items-center justify-center h-9 rounded-[10px] text-sm font-medium transition-all duration-300 active:scale-[0.98]
            ${collapsed ? 'px-0' : 'gap-2 px-2 justify-start'}
            ${isSkill ? 'text-dd-text' : 'text-dd-text-secondary'}`}
          title="创作经验包"
        >
          <Wrench size={16} className="shrink-0" />
          <span className={`whitespace-nowrap transition-all duration-200 ${collapsed ? 'w-0 opacity-0 overflow-hidden' : 'opacity-100'}`}>
            创作经验包
          </span>
        </button>
      </div>
    </div>
  );
}
