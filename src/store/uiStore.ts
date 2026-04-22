'use client';

import { create } from 'zustand';

type TopMode = 'chat' | 'create-skill' | 'admin';
type ChatSubPage = 'chat' | 'skills-store';
type SkillSubPage = 'create' | 'skills-store' | 'my-plugins';

export interface PendingSkill {
  id: string;
  name: string;
  icon: string;
}

export interface TestingSkill {
  id: string;
  name: string;
  icon: string;
}

export interface SourceItem {
  url: string;
  title: string;
  description?: string;
  date?: string;
  favicon?: string;
  siteName?: string;
  coverImage?: string;
  authorName?: string;
  authorAvatar?: string;
  type?: 'web' | 'xhs' | 'article';
  likes?: number;
}

interface UIState {
  topMode: TopMode;
  chatSubPage: ChatSubPage;
  skillSubPage: SkillSubPage;
  sidebarCollapsed: boolean;
  pendingSkill: PendingSkill | null;
  testingSkill: TestingSkill | null;
  setTopMode: (mode: TopMode) => void;
  setChatSubPage: (page: ChatSubPage) => void;
  setSkillSubPage: (page: SkillSubPage) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setPendingSkill: (skill: PendingSkill | null) => void;
  setTestingSkill: (skill: TestingSkill | null) => void;

  // Test preview mode
  previewMode: 'app' | 'pc';
  setPreviewMode: (mode: 'app' | 'pc') => void;

  // Skill creation loading placeholder
  creatingSkillName: string | null;
  setCreatingSkillName: (name: string | null) => void;

  // Created skill (shown in header before entering test mode)
  createdSkill: { id: string; name: string; icon: string } | null;
  setCreatedSkill: (skill: { id: string; name: string; icon: string } | null) => void;

  // Skill list refresh trigger
  skillListVersion: number;
  bumpSkillListVersion: () => void;

  // Sources sidebar
  sourcesSidebarOpen: boolean;
  sourcesSidebarItems: SourceItem[];
  openSourcesSidebar: (sources: SourceItem[]) => void;
  closeSourcesSidebar: () => void;

  // Legacy compat
  currentPage: string;
  setCurrentPage: (page: string) => void;
  createSkillMode: boolean;
  setCreateSkillMode: (mode: boolean) => void;
}

function getSavedTopMode(): TopMode {
  if (typeof window === 'undefined') return 'chat';
  const v = localStorage.getItem('dots-topMode');
  return v === 'create-skill' ? 'create-skill' : 'chat';
}

export const useUIStore = create<UIState>((set) => ({
  topMode: getSavedTopMode(),
  chatSubPage: 'chat',
  skillSubPage: 'create',
  sidebarCollapsed: false,
  pendingSkill: null,
  testingSkill: null,
  creatingSkillName: null,
  setCreatingSkillName: (creatingSkillName) => set({ creatingSkillName }),
  createdSkill: null,
  setCreatedSkill: (createdSkill) => set({ createdSkill }),
  skillListVersion: 0,
  bumpSkillListVersion: () => set((s) => ({ skillListVersion: s.skillListVersion + 1, creatingSkillName: null })),
  sourcesSidebarOpen: false,
  sourcesSidebarItems: [],
  openSourcesSidebar: (sources) => set({ sourcesSidebarOpen: true, sourcesSidebarItems: sources }),
  closeSourcesSidebar: () => set({ sourcesSidebarOpen: false, sourcesSidebarItems: [] }),
  setTopMode: (topMode) => {
    try { localStorage.setItem('dots-topMode', topMode); } catch {}
    set({ topMode, skillSubPage: 'create', chatSubPage: 'chat', testingSkill: null, createdSkill: null });
  },
  setChatSubPage: (chatSubPage) => set({ chatSubPage }),
  setSkillSubPage: (skillSubPage) => set(skillSubPage === 'create' ? { skillSubPage } : { skillSubPage, testingSkill: null }),
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  previewMode: 'app',
  setPreviewMode: (previewMode) => set({ previewMode }),
  setPendingSkill: (pendingSkill) => set({ pendingSkill }),
  setTestingSkill: (testingSkill) => set({ testingSkill }),

  // Legacy compat
  get currentPage() { return 'chat'; },
  setCurrentPage: (page: string) => {
    if (page === 'skills-store') {
      try { localStorage.setItem('dots-topMode', 'create-skill'); } catch {}
      set({ topMode: 'create-skill', skillSubPage: 'skills-store' });
    } else {
      try { localStorage.setItem('dots-topMode', 'chat'); } catch {}
      set({ topMode: 'chat' });
    }
  },
  createSkillMode: false,
  setCreateSkillMode: () => {},
}));
