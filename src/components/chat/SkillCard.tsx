'use client';

import { useState, useEffect, useRef } from 'react';
import { FlaskConical } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

export interface SkillExample {
  input: string;
  output: string;
}

export interface SkillCreatedData {
  name: string;
  id: string;
  icon: string;
  description: string;
  detail: string;
  triggers: string[];
  examples?: SkillExample[];
  version: string;
  conversationId: string;
}

interface Props {
  skill: SkillCreatedData;
}

export function SkillCard({ skill }: Props) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedRef = useRef(false);

  // Auto-save (publish + install) on mount — skip if already saved
  useEffect(() => {
    if (savedRef.current) return;
    savedRef.current = true;

    const autoSave = async () => {
      // Check if skill already exists and is installed
      try {
        const checkRes = await fetch('/api/skills');
        const allSkills = await checkRes.json();
        const existing = allSkills.find((s: { id: string; installed: boolean }) => s.id === skill.id && s.installed);
        if (existing) {
          // If existing skill is missing files or conversationId, update it
          const needsUpdate = existing.files === '{}' || !existing.conversationId;
          if (needsUpdate && skill.conversationId) {
            let filesToSave: Record<string, string> = {};
            try {
              const res = await fetch(`/api/skills/files?conversationId=${skill.conversationId}`);
              const data = await res.json();
              if (data.files && Object.keys(data.files).length > 0) {
                filesToSave = data.files;
              }
            } catch {}
            await fetch('/api/skills/publish', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: skill.id,
                name: skill.name,
                icon: skill.icon,
                description: skill.description,
                detail: skill.detail,
                examples: JSON.stringify(skill.examples || []),
                author: '我',
                isOfficial: false,
                version: skill.version || '1.0.0',
                conversationId: skill.conversationId,
                files: JSON.stringify(filesToSave),
              }),
            });
          }
          setSaved(true);
          useUIStore.getState().setCreatedSkill({ id: skill.id, name: skill.name, icon: skill.icon });
          return;
        }
      } catch {}

      setSaving(true);
      try {
        // Fetch files from snapshot (with retry for race condition)
        let filesToSave: Record<string, string> = {};
        if (skill.conversationId) {
          for (let i = 0; i < 3; i++) {
            try {
              const res = await fetch(`/api/skills/files?conversationId=${skill.conversationId}`);
              const data = await res.json();
              if (data.files && Object.keys(data.files).length > 0) {
                filesToSave = data.files;
                break;
              }
            } catch {}
            if (i < 2) await new Promise(r => setTimeout(r, 1500));
          }
        }

        await fetch('/api/skills/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: skill.id,
            name: skill.name,
            icon: skill.icon,
            description: skill.description,
            detail: skill.detail,
            examples: JSON.stringify(skill.examples || []),
            author: '我',
            isOfficial: false,
            version: skill.version || '1.0.0',
            conversationId: skill.conversationId,
            files: JSON.stringify(filesToSave),
          }),
        });
        await fetch('/api/skills/install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ skillId: skill.id }),
        });
        setSaved(true);
        useUIStore.getState().setCreatedSkill({ id: skill.id, name: skill.name, icon: skill.icon });
        useUIStore.getState().bumpSkillListVersion();
      } catch {}
      setSaving(false);
    };

    autoSave();
  }, [skill]);

  const testingSkill = useUIStore((s) => s.testingSkill);
  const isTesting = !!testingSkill;

  const handleTest = () => {
    if (isTesting) return;
    useUIStore.getState().setTestingSkill({
      id: skill.id,
      name: skill.name,
      icon: skill.icon,
    });
  };

  return (
    <div
      className={`my-3 rounded-xl border border-[rgba(0,0,0,0.08)] bg-white overflow-hidden transition-colors ${isTesting ? '' : 'cursor-pointer hover:bg-[#fafafa] active:scale-[0.99]'}`}
      onClick={handleTest}
    >
      <div className="flex items-center gap-4 px-4 py-3">
        <div className="w-12 h-12 rounded-xl bg-[#f5f5f5] flex items-center justify-center text-2xl shrink-0">
          {skill.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-medium text-dd-text">{skill.name}</div>
          <div className="text-[12px] text-dd-text-tertiary leading-4 line-clamp-1">{skill.description}</div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5">
          {saving && (
            <span className="text-[12px] text-dd-text-tertiary flex items-center gap-1">
              <div className="w-3 h-3 border-[1.5px] border-dd-text-tertiary/40 border-t-dd-text-secondary rounded-full animate-spin" />
              保存中
            </span>
          )}
          {saved && (
            <button
              onClick={handleTest}
              disabled={isTesting}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[12px] font-medium transition-colors active:scale-[0.98]
                ${isTesting
                  ? 'bg-black/[0.06] text-dd-text-tertiary cursor-default'
                  : 'bg-dd-accent text-white hover:bg-dd-accent-hover'
                }`}
            >
              <FlaskConical width={12} height={12} />
              {isTesting ? '测试中' : '测试'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
