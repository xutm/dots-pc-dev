'use client';

import { create } from 'zustand';
import type { SkillMeta } from '@/types/skill';

interface SkillState {
  skills: SkillMeta[];
  activeSkillId: string | null;
  activeFilePath: string | null;
  setSkills: (skills: SkillMeta[]) => void;
  setActiveSkill: (id: string | null) => void;
  setActiveFile: (path: string | null) => void;
}

export const useSkillStore = create<SkillState>((set) => ({
  skills: [],
  activeSkillId: null,
  activeFilePath: null,
  setSkills: (skills) => set({ skills }),
  setActiveSkill: (activeSkillId) =>
    set({ activeSkillId, activeFilePath: null }),
  setActiveFile: (activeFilePath) => set({ activeFilePath }),
}));
