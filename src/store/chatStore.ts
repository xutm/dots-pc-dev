'use client';

import { create } from 'zustand';
import type { Conversation, Message } from '@/types/chat';
import { parseMessageParts } from '@/lib/chat/messageParts';

type ConvType = 'chat' | 'skill';

interface ChatState {
  // Chat-side state
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  loaded: boolean;

  // Skill-side state
  skillConversations: Conversation[];
  activeSkillConversationId: string | null;
  skillMessages: Message[];
  skillLoaded: boolean;

  // Shared
  isStreaming: boolean;
  loadingConversationId: string | null;

  loadConversations: (type?: ConvType) => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  createConversation: (title: string, type?: ConvType) => Promise<Conversation>;
  setActiveConversation: (id: string | null) => void;
  setActiveSkillConversation: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  setSkillMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  saveMessage: (msg: { conversationId: string; role: string; content: string; skillId?: string }) => Promise<Message>;
  updateLastMessage: (content: string) => void;
  saveLastMessage: () => Promise<void>;
  setIsStreaming: (streaming: boolean) => void;
  setLoadingConversationId: (id: string | null) => void;
  deleteConversation: (id: string, type?: ConvType) => Promise<void>;
  updateConversationTitle: (id: string, title: string, type?: ConvType) => void;

  // Legacy compat
  addConversation: (conversation: Conversation) => void;
  setConversations: (conversations: Conversation[]) => void;
}

function parseConv(r: Record<string, string>): Conversation {
  return {
    id: r.id,
    title: r.title,
    type: (r.type as ConvType) || 'chat',
    skillId: r.skillId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  loaded: false,

  skillConversations: [],
  activeSkillConversationId: null,
  skillMessages: [],
  skillLoaded: false,

  isStreaming: false,
  loadingConversationId: null,

  loadConversations: async (type: ConvType = 'chat') => {
    try {
      const res = await fetch(`/api/conversations?type=${type}`);
      const rows = await res.json();
      const convs = rows.map(parseConv);
      if (type === 'skill') {
        set({ skillConversations: convs, skillLoaded: true });
      } else {
        set({ conversations: convs, loaded: true });
      }
    } catch {
      if (type === 'skill') {
        set({ skillLoaded: true });
      } else {
        set({ loaded: true });
      }
    }
  },

  loadMessages: async (conversationId: string) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}`);
      const data = await res.json();
      const msgs: Message[] = (data.messages || []).map((m: Record<string, unknown>) => ({
        id: m.id,
        conversationId: m.conversationId,
        role: m.role,
        content: m.content,
        parts: parseMessageParts(m.parts),
        skillId: m.skillId,
        createdAt: m.createdAt,
      }));
      set({ messages: msgs });
    } catch {
      set({ messages: [] });
    }
  },

  createConversation: async (title: string, type: ConvType = 'chat') => {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, type }),
    });
    const row = await res.json();
    const conv = parseConv(row);
    if (type === 'skill') {
      set((state) => ({ skillConversations: [conv, ...state.skillConversations] }));
    } else {
      set((state) => ({ conversations: [conv, ...state.conversations] }));
    }
    return conv;
  },

  setActiveConversation: (id) => set({ activeConversationId: id }),
  setActiveSkillConversation: (id) => set({ activeSkillConversationId: id }),
  setMessages: (messages) => set({ messages }),
  setSkillMessages: (messages) => set({ skillMessages: messages }),

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  saveMessage: async (msg) => {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msg),
    });
    const row = await res.json();
    return {
      id: row.id,
      conversationId: row.conversationId,
      role: row.role,
      content: row.content,
      parts: parseMessageParts(row.parts),
      skillId: row.skillId,
      createdAt: row.createdAt,
    } as Message;
  },

  updateLastMessage: (content) =>
    set((state) => {
      const msgs = [...state.messages];
      if (msgs.length > 0) {
        msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content };
      }
      return { messages: msgs };
    }),

  saveLastMessage: async () => {
    const { messages } = get();
    const last = messages[messages.length - 1];
    if (!last) return;
    try {
      await fetch('/api/messages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: last.id, content: last.content }),
      });
    } catch {}
  },

  setIsStreaming: (isStreaming) => set({ isStreaming }),
  setLoadingConversationId: (id) => set({ loadingConversationId: id }),

  deleteConversation: async (id: string, type: ConvType = 'chat') => {
    if (type === 'skill') {
      set((state) => ({
        skillConversations: state.skillConversations.filter((c) => c.id !== id),
        activeSkillConversationId:
          state.activeSkillConversationId === id ? null : state.activeSkillConversationId,
      }));
    } else {
      set((state) => ({
        conversations: state.conversations.filter((c) => c.id !== id),
        activeConversationId:
          state.activeConversationId === id ? null : state.activeConversationId,
        messages: state.activeConversationId === id ? [] : state.messages,
      }));
    }
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
    } catch {}
  },

  updateConversationTitle: (id, title, type: ConvType = 'chat') =>
    set((state) => {
      const key = type === 'skill' ? 'skillConversations' : 'conversations';
      return {
        [key]: state[key].map((conversation) =>
          conversation.id === id
            ? { ...conversation, title, updatedAt: new Date().toISOString() }
            : conversation
        ),
      };
    }),

  // Legacy compat
  addConversation: (conversation) =>
    set((state) => ({ conversations: [conversation, ...state.conversations] })),
  setConversations: (conversations) => set({ conversations }),
}));
