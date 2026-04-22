'use client';

import { Search, Plus, ChevronRight, File } from 'lucide-react';
import type { SkillMeta } from '@/types/skill';

interface Props {
  skills: SkillMeta[];
  selectedSkill: SkillMeta | null;
  selectedFile: string;
  onSelectSkill: (skill: SkillMeta) => void;
  onSelectFile: (file: string) => void;
}

// Simulated file structure per skill
const SKILL_FILES: Record<string, string[]> = {
  'schengen-itinerary': ['SKILL.md', 'prompt.txt', 'templates/', 'templates/itinerary.hbs', 'LICENSE.txt'],
  'rental-contract-check': ['SKILL.md', 'prompt.txt', 'checklist.json'],
  'gift-recommendation': ['SKILL.md', 'prompt.txt', 'categories.json'],
  'meal-planner': ['SKILL.md', 'prompt.txt', 'templates/', 'templates/weekly-menu.hbs'],
  'resume-polish': ['SKILL.md', 'prompt.txt', 'templates/', 'templates/resume.hbs'],
};

export function SkillFileTree({ skills, selectedSkill, selectedFile, onSelectSkill, onSelectFile }: Props) {
  const files = selectedSkill ? (SKILL_FILES[selectedSkill.id] || ['SKILL.md', 'prompt.txt']) : [];

  return (
    <div className="w-[260px] border-r border-dd-border bg-white flex flex-col shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-dd-border">
        <span className="text-sm font-semibold text-dd-text">经验包列表</span>
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-lg hover:bg-black/5 text-dd-text-secondary transition-colors">
            <Search width={14} height={14} />
          </button>
          <button className="p-1.5 rounded-lg hover:bg-black/5 text-dd-text-secondary transition-colors">
            <Plus width={14} height={14} />
          </button>
        </div>
      </div>

      {/* Skill list & files */}
      <div className="flex-1 overflow-y-auto py-2">
        <div className="px-3 mb-2">
          <span className="text-[11px] font-semibold text-dd-text-tertiary uppercase tracking-[1px] px-1">
            示例
          </span>
        </div>

        {skills.map((skill) => (
          <div key={skill.id}>
            <button
              onClick={() => onSelectSkill(skill)}
              className={`w-full flex items-center gap-2 px-4 py-2 text-left text-[13px] transition-colors duration-150
                ${selectedSkill?.id === skill.id
                  ? 'text-dd-accent-dark font-medium bg-dd-accent-light'
                  : 'text-dd-text hover:bg-black/[0.04]'
                }`}
            >
              <span className="text-sm">{skill.icon}</span>
              <span className="truncate">{skill.name}</span>
            </button>

            {/* File tree for selected skill */}
            {selectedSkill?.id === skill.id && (
              <div className="ml-6 border-l border-dd-border">
                {files.map((file) => {
                  const isDir = file.endsWith('/');
                  const displayName = isDir ? file.slice(0, -1) : file;
                  const indent = file.includes('/') && !isDir ? 'ml-4' : '';

                  return (
                    <button
                      key={file}
                      onClick={() => !isDir && onSelectFile(file)}
                      className={`w-full flex items-center gap-1.5 px-3 py-1.5 text-left text-[12px] transition-colors duration-150 ${indent}
                        ${isDir
                          ? 'text-dd-text-secondary font-medium cursor-default'
                          : selectedFile === file
                            ? 'text-dd-accent-dark bg-dd-accent-light/50'
                            : 'text-dd-text-secondary hover:text-dd-text hover:bg-black/[0.04]'
                        }`}
                    >
                      {isDir ? (
                        <ChevronRight width={12} height={12} />
                      ) : (
                        <File width={12} height={12} strokeWidth={1.5} />
                      )}
                      <span className="truncate">{displayName.split('/').pop()}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
