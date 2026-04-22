'use client';

import { X, Plus } from 'lucide-react';
import { SkillDetailContent, type SkillDetailData } from '@/components/skills/SkillDetailContent';

export interface SkillDetailModalProps {
  skill: SkillDetailData;
  onClose: () => void;
  onInstall?: () => void;
  onUninstall?: () => void;
  onTryUse?: () => void;
  installing?: boolean;
  loadingFiles?: boolean;
}

export function SkillDetailModal({
  skill,
  onClose,
  onInstall,
  onUninstall,
  onTryUse,
  installing,
}: SkillDetailModalProps) {
  const hasFooter = !!(onInstall || onUninstall || onTryUse);

  const footer = hasFooter ? (
    <div className="flex justify-end gap-3 pt-2">
      {onTryUse && !skill.installed && (
        <button
          onClick={onTryUse}
          className="px-5 py-2.5 rounded-xl text-[14px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:bg-black/[0.02] transition-all active:scale-[0.98]"
        >
          试用
        </button>
      )}
      {onUninstall && skill.installed && (
        <button
          onClick={onUninstall}
          className="px-5 py-2.5 rounded-xl text-[14px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-all active:scale-[0.98]"
        >
          取消安装
        </button>
      )}
      {onInstall && !skill.installed && (
        <button
          onClick={onInstall}
          disabled={installing}
          className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[14px] font-medium bg-dd-accent text-white hover:bg-dd-accent-hover transition-all active:scale-[0.98] disabled:opacity-50"
        >
          <Plus width={14} height={14} strokeWidth={2.5} />
          {installing ? '安装中...' : '安装'}
        </button>
      )}
      {skill.installed && !onUninstall && (
        <span className="flex items-center px-5 py-2.5 rounded-xl text-[14px] font-medium bg-dd-accent/10 text-dd-accent">
          已安装
        </span>
      )}
    </div>
  ) : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] w-full max-w-[640px] max-h-[80vh] min-h-[480px] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 pb-4 flex justify-between items-start">
          <div className="flex-1" />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors shrink-0"
          >
            <X width={18} height={18} />
          </button>
        </div>
        <div className="px-6 pb-6 flex flex-col flex-1">
          <SkillDetailContent
            skill={skill}
            footer={footer}
          />
          <div className="flex-1" />
        </div>
      </div>
    </div>
  );
}
