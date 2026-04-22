import type { UIMessage } from '@ai-sdk/react';

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  parts?: UIMessage['parts'] | null;
  skillId?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  type: 'chat' | 'skill';
  skillId?: string;
  createdAt: string;
  updatedAt: string;
}
