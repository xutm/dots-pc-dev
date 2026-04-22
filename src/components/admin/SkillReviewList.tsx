'use client';

import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, Clock, Globe, XCircle, Search } from 'lucide-react';
import { SkillDetailModal } from '@/components/SkillDetailModal';
import { SkeletonTableRow } from '@/components/ui/Skeleton';

type SkillStatus = 'draft' | 'reviewing' | 'published' | 'offline';

const STATUS_CONFIG: Record<SkillStatus, { label: string; color: string; bg: string; icon: typeof Clock }> = {
  draft:     { label: '待审核', color: 'text-amber-600',       bg: 'bg-amber-500/10',      icon: Clock },
  reviewing: { label: '审核中', color: 'text-blue-600',        bg: 'bg-blue-500/10',       icon: Clock },
  published: { label: '已上线', color: 'text-green-600',       bg: 'bg-green-500/10',      icon: Globe },
  offline:   { label: '已下线', color: 'text-dd-text-tertiary', bg: 'bg-black/[0.04]',     icon: XCircle },
};

const TAB_FILTERS: { key: 'all' | SkillStatus; label: string }[] = [
  { key: 'all',       label: '全部' },
  { key: 'draft',     label: '待审核' },
  { key: 'published', label: '已上线' },
  { key: 'offline',   label: '已下线' },
];

interface SkillItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  detail: string;
  author: string;
  isOfficial: boolean;
  version: string;
  status: SkillStatus;
  files: string;
  examples: { input: string; output: string }[];
  createdAt: string;
  updatedAt: string;
}

export function SkillReviewList() {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | SkillStatus>('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [detailSkill, setDetailSkill] = useState<SkillItem | null>(null);

  const fetchSkills = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/skills');
      const data: SkillItem[] = await res.json();
      // Sort: draft first, then by updatedAt desc
      data.sort((a, b) => {
        const order: Record<string, number> = { draft: 0, reviewing: 1, published: 2, offline: 3 };
        const diff = (order[a.status] ?? 9) - (order[b.status] ?? 9);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
      setSkills(data);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSkills(); }, [fetchSkills]);

  const handleUpdateStatus = async (id: string, status: SkillStatus) => {
    setUpdatingId(id);
    try {
      await fetch('/api/admin/skills', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      setSkills((prev) => prev.map((s) => s.id === id ? { ...s, status } : s));
    } catch {}
    setUpdatingId(null);
  };

  const filtered = skills.filter((s) => {
    if (activeTab !== 'all' && s.status !== activeTab) return false;
    if (search && !s.name.includes(search) && !s.description.includes(search) && !s.id.includes(search)) return false;
    return true;
  });

  const counts = {
    all: skills.length,
    draft: skills.filter((s) => s.status === 'draft').length,
    published: skills.filter((s) => s.status === 'published').length,
    offline: skills.filter((s) => s.status === 'offline').length,
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-8 pt-7 pb-0">
        <h1 className="text-[20px] font-semibold text-dd-text mb-1">经验包审核管理</h1>
        <p className="text-[13px] text-dd-text-tertiary">审核用户提交的经验包，通过后即上线</p>
      </div>

      {/* Tabs + Search */}
      <div className="flex items-center justify-between px-8 py-4 border-b border-dd-border">
        <div className="flex items-center gap-1">
          {TAB_FILTERS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors
                ${activeTab === tab.key
                  ? 'bg-dd-text text-white'
                  : 'text-dd-text-secondary hover:bg-black/[0.04]'
                }`}
            >
              {tab.label}
              <span className={`ml-1.5 text-[11px] ${activeTab === tab.key ? 'text-white/70' : 'text-dd-text-tertiary'}`}>
                {counts[tab.key as keyof typeof counts] ?? 0}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f5f5f5] w-[240px]">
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

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <table className="w-full">
            <thead>
              <tr className="text-[11px] font-semibold text-dd-text-tertiary uppercase tracking-wider border-b border-dd-border">
                <th className="text-left px-8 py-3">经验包</th>
                <th className="text-left px-4 py-3">作者</th>
                <th className="text-left px-4 py-3">版本</th>
                <th className="text-left px-4 py-3">状态</th>
                <th className="text-left px-4 py-3">提交时间</th>
                <th className="text-right px-8 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 8 }).map((_, i) => <SkeletonTableRow key={i} />)}
            </tbody>
          </table>
        ) : filtered.length === 0 ? (
          <div className="px-8 py-12 text-center text-[13px] text-dd-text-tertiary">
            {search ? '没有找到匹配的经验包' : '暂无数据'}
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-[11px] font-semibold text-dd-text-tertiary uppercase tracking-wider border-b border-dd-border">
                <th className="text-left px-8 py-3">经验包</th>
                <th className="text-left px-4 py-3">作者</th>
                <th className="text-left px-4 py-3">版本</th>
                <th className="text-left px-4 py-3">状态</th>
                <th className="text-left px-4 py-3">提交时间</th>
                <th className="text-right px-8 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((skill) => {
                const st = STATUS_CONFIG[skill.status] || STATUS_CONFIG.draft;
                const StIcon = st.icon;
                const isUpdating = updatingId === skill.id;

                return (
                  <tr key={skill.id} className="border-b border-[rgba(0,0,0,0.04)] hover:bg-[#fafafa] transition-colors">
                    {/* Skill info */}
                    <td className="px-8 py-3.5">
                      <div
                        className="flex items-center gap-3 cursor-pointer group"
                        onClick={() => setDetailSkill(skill)}
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#f5f5f5] flex items-center justify-center text-lg shrink-0">
                          {skill.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-dd-text truncate group-hover:text-dd-accent transition-colors">{skill.name}</div>
                          <div className="text-[11px] text-dd-text-tertiary truncate max-w-[240px]">{skill.description}</div>
                        </div>
                      </div>
                    </td>
                    {/* Author */}
                    <td className="px-4 py-3.5 text-[13px] text-dd-text-secondary">{skill.author}</td>
                    {/* Version */}
                    <td className="px-4 py-3.5 text-[13px] text-dd-text-tertiary">{skill.version}</td>
                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${st.color} ${st.bg}`}>
                        <StIcon size={11} />
                        {st.label}
                      </span>
                    </td>
                    {/* Date */}
                    <td className="px-4 py-3.5 text-[12px] text-dd-text-tertiary">
                      {new Date(skill.createdAt).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    {/* Actions */}
                    <td className="px-8 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {skill.status === 'draft' && (
                          <button
                            onClick={() => handleUpdateStatus(skill.id, 'published')}
                            disabled={isUpdating}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-green-500 text-white hover:bg-green-600 transition-colors active:scale-[0.98] disabled:opacity-50"
                          >
                            <CheckCircle size={13} />
                            {isUpdating ? '处理中...' : '通过'}
                          </button>
                        )}
                        {skill.status === 'draft' && (
                          <button
                            onClick={() => handleUpdateStatus(skill.id, 'offline')}
                            disabled={isUpdating}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:bg-black/[0.02] transition-colors active:scale-[0.98] disabled:opacity-50"
                          >
                            拒绝
                          </button>
                        )}
                        {skill.status === 'published' && (
                          <button
                            onClick={() => handleUpdateStatus(skill.id, 'offline')}
                            disabled={isUpdating}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium text-red-500 border border-red-200 hover:bg-red-50 transition-colors active:scale-[0.98] disabled:opacity-50"
                          >
                            下线
                          </button>
                        )}
                        {skill.status === 'offline' && (
                          <button
                            onClick={() => handleUpdateStatus(skill.id, 'published')}
                            disabled={isUpdating}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium text-dd-accent border border-dd-accent/30 hover:bg-dd-accent/5 transition-colors active:scale-[0.98] disabled:opacity-50"
                          >
                            重新上线
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {detailSkill && (
        <SkillDetailModal
          skill={{
            icon: detailSkill.icon,
            name: detailSkill.name,
            description: detailSkill.description,
            detail: detailSkill.detail,
            version: detailSkill.version,
            author: detailSkill.author,
            isOfficial: detailSkill.isOfficial,
            files: (() => { try { return typeof detailSkill.files === 'string' ? JSON.parse(detailSkill.files) : detailSkill.files; } catch { return {}; } })(),
            examples: detailSkill.examples || [],
          }}
          onClose={() => setDetailSkill(null)}
        />
      )}
    </div>
  );
}
