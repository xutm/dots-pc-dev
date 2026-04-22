'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { GripVertical, ArrowUp, ArrowDown, Search } from 'lucide-react';
import { SkeletonSortRow } from '@/components/ui/Skeleton';

interface SkillItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  author: string;
  isOfficial: boolean;
  status: string;
  sortOrder: number;
  installed: boolean;
}

export function SkillSortManager() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [dirty, setDirty] = useState(false);

  // Drag state
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const dragNodeRef = useRef<HTMLDivElement | null>(null);

  const fetchSkills = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/skills');
      const data: SkillItem[] = await res.json();
      const visible = data
        .filter((s) => s.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      setSkills(visible);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSkills(); }, [fetchSkills]);

  const moveSkill = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= skills.length) return;
    const updated = [...skills];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setSkills(updated);
    setDirty(true);
  };

  const handleDragStart = (idx: number) => {
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) {
      setOverIdx(null);
      return;
    }
    setOverIdx(idx);
  };

  const handleDrop = (idx: number) => {
    if (dragIdx === null || dragIdx === idx) {
      setDragIdx(null);
      setOverIdx(null);
      return;
    }
    const updated = [...skills];
    const [dragged] = updated.splice(dragIdx, 1);
    updated.splice(idx, 0, dragged);
    setSkills(updated);
    setDirty(true);
    setDragIdx(null);
    setOverIdx(null);
  };

  const handleDragEnd = () => {
    setDragIdx(null);
    setOverIdx(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const orders = skills.map((s, i) => ({ id: s.id, sortOrder: i }));
      await fetch('/api/admin/skills/sort', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders }),
      });
      setDirty(false);
    } catch {}
    setSaving(false);
  };

  const filtered = search
    ? skills.filter((s) => s.name.includes(search) || s.description.includes(search))
    : skills;

  const canDrag = !search;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-8 pt-7 pb-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[20px] font-semibold text-dd-text mb-1">经验包推荐排序</h1>
            <p className="text-[13px] text-dd-text-tertiary">拖拽或使用箭头调整展示顺序，排在前面的优先展示</p>
          </div>
          {dirty && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-lg text-[13px] font-medium bg-dd-accent text-white hover:bg-dd-accent-hover transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存排序'}
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="px-8 py-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f5f5f5] w-[280px]">
          <Search size={14} className="text-dd-text-tertiary shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索经验包..."
            className="flex-1 bg-transparent border-none outline-none text-[13px] text-dd-text placeholder:text-dd-text-tertiary"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-8 pb-8">
        {loading ? (
          <div className="flex flex-col gap-1">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonSortRow key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-dd-text-tertiary">暂无数据</div>
        ) : (
          <div className="flex flex-col gap-1">
            {filtered.map((skill, idx) => {
              const realIdx = skills.indexOf(skill);
              const isDragging = dragIdx === realIdx;
              const isOver = overIdx === realIdx && dragIdx !== null && dragIdx !== realIdx;

              return (
                <div
                  key={skill.id}
                  draggable={canDrag}
                  onDragStart={() => handleDragStart(realIdx)}
                  onDragOver={(e) => handleDragOver(e, realIdx)}
                  onDrop={() => handleDrop(realIdx)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-150 select-none
                    ${isDragging ? 'opacity-40 scale-[0.98] border-dd-accent/30 bg-dd-accent/5' : 'border-[rgba(0,0,0,0.06)] bg-white'}
                    ${isOver ? 'border-dd-accent shadow-[0_0_0_1px_rgba(79,207,188,0.3)]' : ''}`}
                >
                  {/* Grip handle */}
                  <div className={`shrink-0 ${canDrag ? 'cursor-grab active:cursor-grabbing' : 'cursor-default opacity-20'}`}>
                    <GripVertical size={16} className="text-dd-text-tertiary/50" />
                  </div>

                  {/* Order number */}
                  <span className="text-[12px] text-dd-text-tertiary w-6 text-center shrink-0 font-mono">
                    {realIdx + 1}
                  </span>

                  {/* Skill info */}
                  <div className="w-9 h-9 rounded-lg bg-[#f5f5f5] flex items-center justify-center text-lg shrink-0">
                    {skill.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-medium text-dd-text truncate">{skill.name}</span>
                      {skill.isOfficial && (
                        <svg width="13" height="13" viewBox="0 0 24 24" className="shrink-0">
                          <circle cx="12" cy="12" r="11" fill="var(--dd-accent)" />
                          <path d="M7 12.5l3 3 7-7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                      )}
                      {skill.author === '我' && (
                        <span className="text-[10px] px-1 py-0.5 rounded bg-dd-accent/10 text-dd-accent-dark font-medium leading-none">我的</span>
                      )}
                    </div>
                    <div className="text-[11px] text-dd-text-tertiary truncate">{skill.description}</div>
                  </div>

                  {/* Move buttons */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => moveSkill(realIdx, -1)}
                      disabled={realIdx === 0 || !!search}
                      className="p-1.5 rounded-md text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      onClick={() => moveSkill(realIdx, 1)}
                      disabled={realIdx === skills.length - 1 || !!search}
                      className="p-1.5 rounded-md text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
