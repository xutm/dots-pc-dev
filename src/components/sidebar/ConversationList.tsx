'use client';

import { useEffect, useState, useRef } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { useChatStore } from '@/store/chatStore';
import { useUIStore } from '@/store/uiStore';
import { ConfirmDialog } from '@/components/ConfirmDialog';

function SkeletonItem() {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl animate-pulse">
      <div className="flex-1 min-w-0">
        <div className="h-[13px] bg-black/[0.06] rounded-md w-[60%]" />
      </div>
    </div>
  );
}

function ConversationMenu({ onDelete, onClose }: { onDelete: () => void; onClose: () => void }) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-full mt-1 z-40 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.1)] border border-black/[0.06] py-1 min-w-[120px]"
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        className="w-full px-3 py-2 text-left text-[13px] text-red-500 hover:bg-black/[0.04] transition-colors"
      >
        删除
      </button>
    </div>
  );
}

export function ConversationList() {
  const { conversations, activeConversationId, loadingConversationId, setActiveConversation, loadConversations, loadMessages, setLoadingConversationId, deleteConversation, loaded } = useChatStore();
  const { setTopMode, setChatSubPage } = useUIStore();

  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (!loaded) {
      loadConversations();
    }
  }, [loaded, loadConversations]);

  const handleSelect = async (id: string) => {
    if (loadingConversationId) return;
    setActiveConversation(id);
    setLoadingConversationId(id);
    try {
      await loadMessages(id);
    } finally {
      setLoadingConversationId(null);
    }
    setTopMode('chat');
    setChatSubPage('chat');
  };

  if (!loaded) {
    return (
      <div className="flex flex-col gap-0.5">
        <SkeletonItem />
        <SkeletonItem />
        <SkeletonItem />
        <SkeletonItem />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="px-2 py-8 text-center text-xs text-dd-text-tertiary">
        还没有对话记录
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-0.5">
        {conversations.map((conv) => {
          const isLoading = loadingConversationId === conv.id;
          const isActive = activeConversationId === conv.id;

          return (
            <div
              key={conv.id}
              onClick={() => handleSelect(conv.id)}
              className={`group relative flex items-center justify-between px-3 py-[7px] rounded-xl cursor-pointer transition-all duration-200
                ${isActive
                  ? 'bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
                  : 'hover:bg-black/[0.04]'
                }
                ${isLoading ? 'pointer-events-none' : ''}`}
            >
              <div className="flex-1 min-w-0 flex items-center gap-2">
                {isLoading && (
                  <div className="w-3.5 h-3.5 shrink-0 border-[1.5px] border-dd-text-tertiary/40 border-t-dd-text-secondary rounded-full animate-spin" />
                )}
                <div className={`text-[13px] font-medium truncate leading-5 ${isLoading ? 'text-dd-text-secondary' : 'text-dd-text'}`}>
                  {conv.title}
                </div>
              </div>

              {/* More button */}
              <div className="relative ml-2 shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpenId(menuOpenId === conv.id ? null : conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-black/[0.06] transition-all duration-150 text-dd-text-tertiary hover:text-dd-text"
                >
                  <MoreHorizontal width={14} height={14} />
                </button>

                {menuOpenId === conv.id && (
                  <ConversationMenu
                    onDelete={() => {
                      setMenuOpenId(null);
                      setDeleteConfirmId(conv.id);
                    }}
                    onClose={() => setMenuOpenId(null)}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {deleteConfirmId && (
        <ConfirmDialog
          title="确定要删除对话吗？"
          description="对话删除后无法恢复"
          confirmText="删除"
          onConfirm={() => {
            deleteConversation(deleteConfirmId);
            setDeleteConfirmId(null);
          }}
          onCancel={() => setDeleteConfirmId(null)}
        />
      )}
    </>
  );
}
