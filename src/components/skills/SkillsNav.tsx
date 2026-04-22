'use client';

import { ChevronLeft, LayoutGrid, Link } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

interface Props {
  activeTab: 'skills' | 'connectors';
  onTabChange: (tab: 'skills' | 'connectors') => void;
}

export function SkillsNav({ activeTab, onTabChange }: Props) {
  const { setSkillSubPage } = useUIStore();

  return (
    <div className="w-[200px] border-r border-dd-border bg-[#f9f9f9] px-3 py-5 flex flex-col gap-1 shrink-0">
      <div className="flex items-center gap-2 px-3 mb-4">
        <button
          onClick={() => setSkillSubPage('skills-store')}
          className="text-dd-text-secondary hover:text-dd-text transition-colors"
        >
          <ChevronLeft width={16} height={16} />
        </button>
        <span className="text-sm font-semibold text-dd-text">自定义</span>
      </div>

      <button
        onClick={() => onTabChange('skills')}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
          ${activeTab === 'skills'
            ? 'bg-dd-accent-light text-dd-accent-dark'
            : 'text-dd-text-secondary hover:bg-black/[0.04]'
          }`}
      >
        <LayoutGrid width={16} height={16} />
        经验包
      </button>

      <button
        onClick={() => onTabChange('connectors')}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
          ${activeTab === 'connectors'
            ? 'bg-dd-accent-light text-dd-accent-dark'
            : 'text-dd-text-secondary hover:bg-black/[0.04]'
          }`}
      >
        <Link width={16} height={16} />
        插件
      </button>
    </div>
  );
}
