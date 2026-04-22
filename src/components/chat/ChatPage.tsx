'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import type { UIMessage } from '@ai-sdk/react';
import { useChatStore } from '@/store/chatStore';
import { useUIStore } from '@/store/uiStore';
import { toUIMessage } from '@/lib/chat/messageParts';
import { WelcomeState } from './WelcomeState';
import { ChatInput, type SubmittedSkill } from './ChatInput';
import { SuggestionCards } from './SuggestionCards';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { useStickyAutoScroll } from './useStickyAutoScroll';

interface ChatPageProps {
  isSkillMode?: boolean;
}

export function ChatPage({ isSkillMode = false }: ChatPageProps) {
  const store = useChatStore();
  const activeConvId = isSkillMode ? store.activeSkillConversationId : store.activeConversationId;
  const setActiveConv = isSkillMode ? store.setActiveSkillConversation : store.setActiveConversation;
  const loadConvs = store.loadConversations;
  const createConv = store.createConversation;
  const updateConversationTitle = store.updateConversationTitle;
  const loadingConversationId = store.loadingConversationId;

  const [suggestionsVisible, setSuggestionsVisible] = useState(true);
  const [formModeActive, setFormModeActive] = useState(false);
  const [templateFormActive, setTemplateFormActive] = useState(false);
  const [input, setInput] = useState('');
  const convIdRef = useRef(activeConvId);
  convIdRef.current = activeConvId;
  const submittingRef = useRef(false);
  const lastSubmitTimeRef = useRef(0);
  const skipConvLoadRef = useRef(false);
  const { containerRef, handleScroll, pinToBottom, maybePinToBottom } = useStickyAutoScroll<HTMLDivElement>();

  const convType = isSkillMode ? 'skill' as const : 'chat' as const;

  const transport = useMemo(() => new DefaultChatTransport({
    api: '/api/chat',
  }), []);

  const {
    messages,
    sendMessage,
    setMessages,
    status,
  } = useChat({
    transport,
    onError: (error) => {
      console.error('[Chat] Stream error:', error);
    },
    onFinish: async ({ message }) => {
      const convId = convIdRef.current;
      if (convId && message.role === 'assistant') {
        const textContent = message.parts
          .filter((p): p is Extract<typeof p, { type: 'text' }> => p.type === 'text')
          .map((p) => p.text)
          .join('');

        if (message.parts.length > 0 || textContent) {
          try {
            await fetch('/api/messages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                conversationId: convId,
                role: 'assistant',
                content: textContent,
                parts: message.parts,
              }),
            });
          } catch (err) {
            console.error('[Chat] Failed to save assistant message:', err);
          }
        }
      }
    },
  });

  const isLoading = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      maybePinToBottom();
    });

    return () => cancelAnimationFrame(rafId);
  }, [messages, isLoading, maybePinToBottom]);

  useEffect(() => {
    if (skipConvLoadRef.current) {
      skipConvLoadRef.current = false;
      return;
    }
    pinToBottom();
    setMessages([]);
    if (activeConvId) {
      fetch(`/api/conversations/${activeConvId}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.messages?.length) {
            const loaded: UIMessage[] = data.messages.map(toUIMessage);
            setMessages(loaded);
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConvId]);

  const generateConversationTitle = useCallback(async (conversationId: string, sourceText: string) => {
    if (isSkillMode) return;

    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generateFromText: sourceText }),
      });
      if (!res.ok) return;
      const row = await res.json();
      if (row?.title) {
        updateConversationTitle(conversationId, row.title, 'chat');
        void loadConvs('chat');
      }
    } catch {}
  }, [isSkillMode, updateConversationTitle, loadConvs]);

  const handleSubmit = useCallback(async (skills: SubmittedSkill[], options?: { includeUI?: boolean }) => {
    const text = input.trim();
    const now = Date.now();
    if (!text || submittingRef.current || now - lastSubmitTimeRef.current < 500) return;
    submittingRef.current = true;
    lastSubmitTimeRef.current = now;

    try {
      let convId = activeConvId;
      let shouldGenerateTitle = false;

      if (!convId) {
        const conv = await createConv(text.slice(0, 30), convType);
        skipConvLoadRef.current = true;
        setActiveConv(conv.id);
        convId = conv.id;
        convIdRef.current = conv.id;
        loadConvs(convType);
        shouldGenerateTitle = !isSkillMode;

        // In skill mode, show a loading placeholder in sidebar
        if (isSkillMode) {
          useUIStore.getState().setCreatingSkillName(text.slice(0, 15) + (text.length > 15 ? '...' : ''));
        }
      }

      // Embed skill marker in message text for display
      const skillIds = skills.map((s) => s.id);
      const messageText = skills.length > 0
        ? `<!--SKILLS_USED:${JSON.stringify(skills)}-->${text}`
        : text;

      // Fire-and-forget: persist message without blocking UI
      fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: convId,
          role: 'user',
          content: messageText,
        }),
      }).catch(() => {});

      setInput('');
      pinToBottom();
      sendMessage(
        { text: messageText },
        { body: { skillIds, conversationId: convId, createSkillMode: isSkillMode, includeUI: options?.includeUI } }
      );
      if (shouldGenerateTitle && convId) {
        void generateConversationTitle(convId, text);
      }
    } finally {
      submittingRef.current = false;
    }
  }, [input, activeConvId, createConv, setActiveConv, loadConvs, sendMessage, isSkillMode, convType, generateConversationTitle, pinToBottom]);

  const handleDirectSend = useCallback(async (text: string) => {
    const now = Date.now();
    if (!text || submittingRef.current || now - lastSubmitTimeRef.current < 500) return;
    submittingRef.current = true;
    lastSubmitTimeRef.current = now;

    try {
      let convId = activeConvId;
      let shouldGenerateTitle = false;
      if (!convId) {
        const conv = await createConv(text.slice(0, 30), convType);
        skipConvLoadRef.current = true;
        setActiveConv(conv.id);
        convId = conv.id;
        convIdRef.current = conv.id;
        loadConvs(convType);
        shouldGenerateTitle = !isSkillMode;
      }

      fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: convId, role: 'user', content: text }),
      }).catch(() => {});

      pinToBottom();
      sendMessage(
        { text },
        { body: { skillIds: [], conversationId: convId, createSkillMode: isSkillMode } }
      );
      if (shouldGenerateTitle && convId) {
        void generateConversationTitle(convId, text);
      }
    } finally {
      submittingRef.current = false;
    }
  }, [activeConvId, createConv, setActiveConv, loadConvs, sendMessage, isSkillMode, convType, generateConversationTitle, pinToBottom]);

  const hasMessages = messages.length > 0;

  return (
    <div className="flex flex-col h-full">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
        style={{ overflowAnchor: 'none' }}
      >
        {(loadingConversationId || (activeConvId && !hasMessages)) ? (
          <div className="max-w-3xl mx-auto w-full px-6 py-8">
            <div className="flex flex-col gap-6">
              {/* User message skeleton */}
              <div className="flex justify-end">
                <div className="w-[45%] h-12 bg-[#f0f0f0] rounded-[22px] rounded-br-[6px] animate-pulse" />
              </div>
              {/* Assistant message skeleton */}
              <div className="flex flex-col gap-3">
                <div className="h-4 bg-black/[0.04] rounded-md w-[80%] animate-pulse" />
                <div className="h-4 bg-black/[0.04] rounded-md w-[65%] animate-pulse" />
                <div className="h-4 bg-black/[0.04] rounded-md w-[40%] animate-pulse" />
              </div>
              {/* Second pair */}
              <div className="flex justify-end">
                <div className="w-[30%] h-12 bg-[#f0f0f0] rounded-[22px] rounded-br-[6px] animate-pulse" />
              </div>
              <div className="flex flex-col gap-3">
                <div className="h-4 bg-black/[0.04] rounded-md w-[70%] animate-pulse" />
                <div className="h-4 bg-black/[0.04] rounded-md w-[55%] animate-pulse" />
              </div>
            </div>
          </div>
        ) : !hasMessages ? (
          <div className="flex flex-col items-center justify-center h-full">
            <WelcomeState isSkillMode={isSkillMode} />
          </div>
        ) : (
          <div className="max-w-3xl mx-auto w-full px-6 py-8">
            <div className="flex flex-col gap-4">
              {messages.map((msg, idx) => {
                // Find the last assistant message index
                const lastAssistantIdx = messages.reduce((acc, m, i) => m.role === 'assistant' ? i : acc, -1);

                return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onEdit={(text) => setInput(text)}
                  isLastAssistant={msg.role === 'assistant' && idx === lastAssistantIdx && !isLoading}
                  onResend={() => {
                    // Find the last user message before this assistant message
                    for (let i = idx - 1; i >= 0; i--) {
                      if (messages[i].role === 'user') {
                        const rawText = messages[i].parts
                          .filter((p) => p.type === 'text')
                          .map((p) => (p as { type: 'text'; text: string }).text)
                          .join('');
                        const convId = activeConvId || convIdRef.current;
                        if (!convId) return;
                        pinToBottom();
                        sendMessage({ text: rawText }, { body: { skillIds: [], conversationId: convId, createSkillMode: isSkillMode } });
                        break;
                      }
                    }
                  }}
                />
                );
              })}
              {isLoading && <TypingIndicator />}
            </div>
          </div>
        )}
      </div>

      {!hasMessages && suggestionsVisible && !formModeActive && !(isSkillMode && useUIStore.getState().testingSkill) && (
        <SuggestionCards
          onClose={() => setSuggestionsVisible(false)}
          onSelect={(prompt) => { setInput(prompt); setTemplateFormActive(false); }}
          onDirectSend={handleDirectSend}
          onTemplateFormChange={setTemplateFormActive}
          onSkillActivate={(skillId) => {
            fetch('/api/skills')
              .then((r) => r.json())
              .then((data) => {
                const skill = data.find((s: { id: string }) => s.id === skillId);
                if (skill) {
                  useUIStore.getState().setPendingSkill({ id: skill.id, name: skill.name, icon: skill.icon });
                }
              })
              .catch(() => {});
          }}
          isSkillMode={isSkillMode}
        />
      )}

      {!templateFormActive && <ChatInput
        input={input}
        setInput={setInput}
        onSubmit={handleSubmit}
        onFormModeChange={setFormModeActive}
        onFormSubmit={async (text, skills) => {
          let convId = activeConvId;
          let shouldGenerateTitle = false;
          if (!convId) {
            const conv = await createConv(text.slice(0, 30), convType);
            skipConvLoadRef.current = true;
            setActiveConv(conv.id);
            convId = conv.id;
            convIdRef.current = conv.id;
            loadConvs(convType);
            shouldGenerateTitle = !isSkillMode;
          }
          const skillIds = skills.map((s) => s.id);
          const messageText = skills.length > 0
            ? `<!--SKILLS_USED:${JSON.stringify(skills)}-->${text}`
            : text;
          try {
            await fetch('/api/messages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ conversationId: convId, role: 'user', content: messageText }),
            });
          } catch {}
          pinToBottom();
          sendMessage({ text: messageText }, { body: { skillIds, conversationId: convId, createSkillMode: isSkillMode } });
          if (shouldGenerateTitle && convId) {
            void generateConversationTitle(convId, text);
          }
        }}
        isLoading={isLoading}
        isSkillMode={isSkillMode}
      />}
    </div>
  );
}
