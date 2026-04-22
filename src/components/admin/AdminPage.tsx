'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Package, FlaskConical, Star, LogOut } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { SkillReviewList } from './SkillReviewList';
import { SkillSortManager } from './SkillSortManager';

const MENU_ITEMS = [
  { key: 'skill-review', label: '经验包管理', icon: Package },
  { key: 'skill-sort', label: '经验包推荐', icon: Star },
  { key: 'skill-eval', label: '经验包评测', icon: FlaskConical },
] as const;

type MenuKey = (typeof MENU_ITEMS)[number]['key'];

export function AdminPage() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>('skill-review');

  const handleBack = () => {
    useUIStore.getState().setTopMode('chat');
  };

  return (
    <div className="flex h-full w-full">
      {/* Left: admin sidebar */}
      <aside className="w-[220px] shrink-0 border-r border-dd-border bg-[#fafafa] flex flex-col">
        {/* Logo + title */}
        <div className="flex items-center gap-2.5 px-4 pt-5 pb-4">
          <Image src="/dots.svg" alt="点点" width={28} height={28} />
          <span className="text-[15px] font-semibold text-dd-text">管理后台</span>
        </div>

        {/* Menu */}
        <nav className="flex-1 px-2.5 flex flex-col gap-0.5">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActiveMenu(item.key)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150
                  ${active
                    ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06)] text-dd-text'
                    : 'text-dd-text-secondary hover:bg-black/[0.03]'
                  }`}
              >
                <Icon size={16} className={active ? 'text-dd-accent' : ''} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Back button */}
        <div className="border-t border-dd-border px-2.5 py-3">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 h-9 px-3 w-full rounded-xl text-[13px] text-dd-text-secondary hover:bg-black/[0.04] transition-colors"
          >
            <LogOut size={15} className="rotate-180" />
            返回用户端
          </button>
        </div>
      </aside>

      {/* Right: content */}
      <main className="flex-1 min-w-0 bg-white overflow-y-auto">
        {activeMenu === 'skill-review' && <SkillReviewList />}
        {activeMenu === 'skill-sort' && <SkillSortManager />}
        {activeMenu === 'skill-eval' && (
          <div className="flex flex-col items-center justify-center h-full text-dd-text-tertiary gap-3">
            <FlaskConical size={40} className="text-dd-text-tertiary/30" />
            <p className="text-[14px]">施工中</p>
          </div>
        )}
      </main>
    </div>
  );
}
