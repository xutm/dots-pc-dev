'use client';

import { SquarePen } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { useChatStore } from '@/store/chatStore';

export function SidebarActions() {
  const { setTopMode } = useUIStore();
  const { setActiveConversation, setMessages } = useChatStore();

  const handleNewChat = () => {
    setActiveConversation(null);
    setMessages([]);
    setTopMode('chat');
  };

  return (
    <div className="px-3 pt-4 pb-2 flex flex-col gap-1">
      <button
        onClick={handleNewChat}
        className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-dd-text hover:bg-black/[0.04] transition-all duration-200 active:scale-[0.98]"
      >
        <SquarePen width={16} height={16} />
        新建对话
      </button>
    </div>
  );
}
