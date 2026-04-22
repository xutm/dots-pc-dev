'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import type { UIMessage } from '@ai-sdk/react';
import { X, Smartphone, Monitor, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChartBlock } from './ChartBlock';
import { useUIStore, type TestingSkill } from '@/store/uiStore';
import { toUIMessage } from '@/lib/chat/messageParts';
import { MessageBubble } from './MessageBubble';
import { TypingIndicator } from './TypingIndicator';
import { ChatInput } from './ChatInput';
import { useStickyAutoScroll } from './useStickyAutoScroll';

type SkillStatus = 'draft' | 'reviewing' | 'published' | 'offline';
type PreviewMode = 'app' | 'pc';

const STATUS_CONFIG: Record<SkillStatus, { label: string; color: string; bg: string }> = {
  draft:     { label: '待发布', color: 'text-amber-600',  bg: 'bg-amber-500/10' },
  reviewing: { label: '审核中', color: 'text-blue-600',   bg: 'bg-blue-500/10' },
  published: { label: '已上线', color: 'text-green-600',  bg: 'bg-green-500/10' },
  offline:   { label: '已下线', color: 'text-dd-text-tertiary', bg: 'bg-black/[0.04]' },
};

interface SkillDetail {
  description: string;
  detail: string;
  version: string;
  author: string;
  isOfficial: boolean;
  status: SkillStatus;
  files: Record<string, string>;
  examples: { input: string; output: string }[];
  installed: boolean;
}

interface Props {
  skill: TestingSkill;
}

/* ── Phone Shell (App preview) — matches Figma 2625:4090 ─── */
function PhoneShell({ children }: { children: React.ReactNode }) {
  // Use a wrapper with scale to fit small screens
  return (
    <div className="flex items-center justify-center flex-1 min-h-0 pb-4 phone-shell-container">
      <div
        className="relative overflow-hidden flex flex-col phone-shell-frame"
        style={{
          width: 300,
          height: 650,
          borderRadius: 38,
          background: '#f5f5f5',
          transform: 'translateZ(0)',
          boxShadow:
            '0 0 0 8px #1c1c1e, 0 0 0 10px #3a3a3c, 0 30px 60px rgba(0,0,0,.25), 0 12px 28px rgba(0,0,0,.15)',
        }}
      >
        {/* Top gradient overlay for status bar area */}
        <div
          className="absolute top-0 left-0 right-0 shrink-0"
          style={{
            height: 92,
            background: 'linear-gradient(180deg, rgba(245,245,245,0.96) 73%, rgba(245,245,245,0.3) 100%)',
            zIndex: 10,
            pointerEvents: 'none',
          }}
        />

        {/* Status bar */}
        <div
          className="flex items-center justify-between shrink-0 relative"
          style={{ height: 41, padding: '0 18px 0 20px', zIndex: 20 }}
        >
          <span style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: -0.3,
            fontFamily: "-apple-system, 'SF Pro Display', sans-serif",
            color: '#141414',
          }}>
            9:41
          </span>
          <div className="flex items-center gap-[3px]">
            {/* Cellular */}
            <svg width="13" height="9" viewBox="0 0 17 11" fill="none">
              <rect x="0" y="7" width="3" height="4" rx="0.8" fill="#141414"/>
              <rect x="4.5" y="4.5" width="3" height="6.5" rx="0.8" fill="#141414"/>
              <rect x="9" y="2" width="3" height="9" rx="0.8" fill="#141414"/>
              <rect x="13.5" y="0" width="3" height="11" rx="0.8" fill="#141414"/>
            </svg>
            {/* Wifi */}
            <svg width="11" height="9" viewBox="0 0 16 12" fill="none">
              <path d="M8 10a1.1 1.1 0 110 2.2A1.1 1.1 0 018 10z" fill="#141414"/>
              <path d="M4.93 8.22a4.35 4.35 0 016.14 0l.93-.93a5.67 5.67 0 00-8 0l.93.93z" fill="#141414"/>
              <path d="M2.81 6.1a7.35 7.35 0 0110.38 0l.93-.93a8.67 8.67 0 00-12.24 0l.93.93z" fill="#141414"/>
              <path d="M.69 3.97a10.35 10.35 0 0114.62 0l.93-.93A11.67 11.67 0 00-.24 3.04l.93.93z" fill="#141414"/>
            </svg>
            {/* Battery */}
            <div className="flex items-center">
              <div className="relative" style={{
                width: 17.5, height: 8.5,
                border: '1px solid rgba(20,20,20,.35)',
                borderRadius: 3,
                opacity: 0.9,
              }}>
                <div style={{
                  position: 'absolute', top: 1.2, left: 1.2,
                  width: 14, height: 4.8,
                  background: '#141414',
                  borderRadius: 1.5,
                }} />
              </div>
              <div style={{
                width: 1.2, height: 3.5,
                background: 'rgba(20,20,20,.4)',
                borderRadius: 0.8,
                marginLeft: 0.8,
              }} />
            </div>
          </div>
        </div>

        {/* Avatar in top-left */}
        <div
          className="absolute shrink-0"
          style={{
            top: 48,
            left: 12,
            width: 27,
            height: 27,
            borderRadius: 27,
            background: 'rgba(255,255,255,0.8)',
            padding: 1.5,
            boxShadow: '0 0 7px rgba(0,0,0,0.04)',
            zIndex: 20,
          }}
        >
          <img
            src="/dots.svg"
            alt="点点"
            style={{ width: 24, height: 24, borderRadius: 24 }}
          />
        </div>

        {/* Chat content inside phone */}
        <div className="flex-1 flex flex-col min-h-0" style={{ zIndex: 1 }}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function TestChatPage({ skill }: Props) {
  const [input, setInput] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [convId, setConvId] = useState<string | null>(null);
  const convIdRef = useRef<string | null>(null);
  const appTextareaRef = useRef<HTMLTextAreaElement>(null);
  const initRef = useRef(false);
  const previewMode = useUIStore((s) => s.previewMode);
  const { containerRef, handleScroll, pinToBottom, maybePinToBottom } = useStickyAutoScroll<HTMLDivElement>();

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
      console.error('[TestChat] Stream error:', error);
    },
    onFinish: async ({ message }) => {
      const id = convIdRef.current;
      if (id && message.role === 'assistant') {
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
                conversationId: id,
                role: 'assistant',
                content: textContent,
                parts: message.parts,
              }),
            });
          } catch (err) {
            console.error('[TestChat] Failed to save assistant message:', err);
          }
        }
      }
    },
  });

  const isLoading = status === 'streaming' || status === 'submitted';

  // Load or create test conversation for this skill
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const init = async () => {
      try {
        const res = await fetch(`/api/conversations?type=skill-test&skillId=${skill.id}`);
        const convs = await res.json();
        if (convs.length > 0) {
          const existing = convs[0];
          setConvId(existing.id);
          convIdRef.current = existing.id;
          const msgRes = await fetch(`/api/conversations/${existing.id}`);
          const data = await msgRes.json();
          if (data.messages?.length) {
            const loaded: UIMessage[] = data.messages.map(toUIMessage);
            setMessages(loaded);
          }
          return;
        }
      } catch {}
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `测试：${skill.name}`,
            type: 'skill-test',
            skillId: skill.id,
          }),
        });
        const conv = await res.json();
        setConvId(conv.id);
        convIdRef.current = conv.id;
      } catch {}
    };

    init();
  }, [skill.id, skill.name, setMessages]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      maybePinToBottom();
    });

    return () => cancelAnimationFrame(rafId);
  }, [messages, isLoading, maybePinToBottom]);

  const handleSubmit = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    let id = convId;
    if (!id) {
      try {
        const res = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `测试：${skill.name}`, type: 'skill-test', skillId: skill.id }),
        });
        const conv = await res.json();
        id = conv.id;
        setConvId(id);
        convIdRef.current = id;
      } catch { return; }
    }

    fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: id, role: 'user', content: text }),
    }).catch(() => {});

    setInput('');
    // Reset textarea height
    if (appTextareaRef.current) {
      appTextareaRef.current.style.height = 'auto';
    }
    pinToBottom();
    sendMessage(
      { text },
      { body: { skillIds: [skill.id], conversationId: id, createSkillMode: false } }
    );
  }, [input, isLoading, convId, skill.id, skill.name, sendMessage, pinToBottom]);

  const hasMessages = messages.length > 0;
  const isApp = previewMode === 'app';

  /* ── Chat content (shared between App & PC) ── */
  const chatMessages = (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className={`flex-1 overflow-y-auto ${isApp ? '' : ''}`}
      style={{ overflowAnchor: 'none' }}
    >
      {!hasMessages ? (
        <div className="flex flex-col items-center justify-center h-full gap-2 text-dd-text-tertiary">
          <img src="/dots.svg" alt="点点" className={isApp ? 'w-7 h-7' : 'w-8 h-8'} />
          <p className={`${isApp ? 'text-[12px]' : 'text-[13px]'}`} style={{ color: 'rgba(20,20,20,.35)' }}>
            测测你的经验包吧～
          </p>
        </div>
      ) : (
        <div className={`w-full ${isApp ? 'px-[8px] pt-[52px] pb-3' : 'max-w-3xl mx-auto px-6 py-8'}`}>
          <div className={`flex flex-col ${isApp ? 'gap-[5px]' : 'gap-4'}`}>
            {messages.map((msg, idx) => {
              const lastAssistantIdx = messages.reduce((acc, m, i) => m.role === 'assistant' ? i : acc, -1);

              if (isApp) {
                const isUser = msg.role === 'user';
                const text = msg.parts
                  .filter((p) => p.type === 'text')
                  .map((p) => (p as { type: 'text'; text: string }).text)
                  .join('');

                // Check if this is the last message in a consecutive group
                const nextMsg = messages[idx + 1];
                const isLastInGroup = !nextMsg || nextMsg.role !== msg.role;

                const prevMsg = messages[idx - 1];

                // Show time separator between user→assistant transitions
                const showTimeSeparator = !isUser && prevMsg?.role === 'user';

                return (
                  <div key={msg.id} className="flex flex-col">
                    {/* Time separator */}
                    {showTimeSeparator && (
                      <div className="flex items-center justify-center" style={{ padding: '12px 0' }}>
                        <span style={{
                          fontSize: 9,
                          lineHeight: '15px',
                          color: 'rgba(10,10,10,.2)',
                          letterSpacing: 0.5,
                          fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
                        }}>
                          刚刚
                        </span>
                      </div>
                    )}

                    {/* Bubble */}
                    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className="relative"
                        style={{
                          maxWidth: 213,
                          padding: '8px 14px',
                          fontSize: 11.2,
                          lineHeight: '19px',
                          letterSpacing: 0.5,
                          borderRadius: 15,
                          wordBreak: 'break-word',
                          whiteSpace: 'pre-wrap',
                          fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
                          ...(isUser
                            ? { background: '#ebebeb', border: '0.5px solid #dedede', color: '#0a0a0a' }
                            : { background: '#fff', border: '0.5px solid #e6e6e6', color: '#0a0a0a' }),
                        }}
                      >
                        {isUser ? text : (
                          <div className="prose-phone"><ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              pre: ({ children }: { children?: React.ReactNode }) => {
                                const child = Array.isArray(children) ? children[0] : children;
                                if (child && typeof child === 'object' && 'props' in child) {
                                  const lang = (child.props.className || '').replace('language-', '');
                                  if (lang === 'chart') {
                                    return <ChartBlock code={String(child.props.children).replace(/\n$/, '')} />;
                                  }
                                }
                                return <pre>{children}</pre>;
                              },
                            }}
                          >
                            {text}
                          </ReactMarkdown></div>
                        )}
                        {/* Bubble tail for last message in group — Figma asset */}
                        {isLastInGroup && (
                          <img
                            src={isUser ? '/icons/phone/bubble-tail-right.svg' : '/icons/phone/bubble-tail-left.svg'}
                            alt=""
                            style={{
                              position: 'absolute',
                              bottom: -6,
                              width: 17,
                              height: 14,
                              ...(isUser
                                ? { right: -2 }
                                : { left: -2, transform: 'scaleX(-1)' }),
                            }}
                          />
                        )}
                      </div>
                    </div>

                  </div>
                );
              }

              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isLastAssistant={msg.role === 'assistant' && idx === lastAssistantIdx && !isLoading}
                />
              );
            })}

            {/* Skill tag indicator — Figma goods icon, shown after last user message block */}
            {isApp && messages.length > 0 && messages[messages.length - 1].role === 'user' && !isLoading && (
              <div className="flex justify-end" style={{ paddingRight: 2 }}>
                <div
                  className="flex items-center gap-[3px]"
                  style={{
                    background: '#fff',
                    border: '0.5px solid rgba(20,20,20,.1)',
                    borderRadius: 7,
                    padding: '3px 7px',
                  }}
                >
                  <span style={{ fontSize: 11, lineHeight: '15px' }}>{skill.icon}</span>
                  <span style={{
                    fontSize: 9,
                    lineHeight: '16px',
                    fontWeight: 500,
                    color: '#141414',
                    letterSpacing: 0.18,
                    fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
                    maxWidth: 50,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {skill.name}
                  </span>
                </div>
              </div>
            )}

            {isLoading && (
              isApp ? (
                <div className="flex justify-start">
                  <div
                    className="flex items-center gap-[3px]"
                    style={{
                      background: '#fff',
                      border: '0.5px solid #e6e6e6',
                      borderRadius: 15,
                      padding: '10px 13px',
                      width: 'fit-content',
                    }}
                  >
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="rounded-full"
                        style={{
                          width: 5, height: 5,
                          background: 'rgba(20,20,20,.3)',
                          animation: `typing-dot 1.3s infinite ease-in-out ${i * 0.18}s`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : <TypingIndicator />
            )}
          </div>
        </div>
      )}
    </div>
  );

  /* ── App-style input bar (inside phone) — Figma 2625:4090 + 2625:4161 ── */
  const inputActive = inputFocused || input.trim().length > 0;

  const appInputBar = (
    <div
      className="shrink-0 flex flex-col"
      style={{
        background: inputActive ? '#fafafa' : '#f7f7f7',
        borderRadius: '20px 20px 0 0',
        boxShadow: '0 -2px 20px rgba(20,20,20,.04)',
        backdropFilter: 'blur(2px)',
        transition: 'background 0.2s ease',
      }}
    >
      {/* Active state: skill tag pill (Figma 2625:4161) */}
      {inputActive && (
        <div style={{ padding: '8px 11px 0' }}>
          <div
            className="inline-flex items-center gap-[2px]"
            style={{
              background: '#fff',
              border: '0.5px solid rgba(20,20,20,.16)',
              borderRadius: 10,
              padding: '5px 6px 5px 8px',
              boxShadow: '0 4px 10px rgba(0,0,0,.02)',
            }}
          >
            <span style={{ fontSize: 11, lineHeight: '15px' }}>{skill.icon}</span>
            <span style={{
              fontSize: 9,
              lineHeight: '16px',
              fontWeight: 500,
              color: '#141414',
              letterSpacing: 0.18,
              fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
              maxWidth: 60,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {skill.name}
            </span>
            {/* Close button — Figma asset */}
            <img src="/icons/phone/skill-tag-close.svg" alt="" style={{ width: 15, height: 15 }} />
          </div>
        </div>
      )}

      <div
        className="flex items-center gap-2"
        style={{ padding: inputActive ? '6px 11px 0' : '7px 11px 3px' }}
      >
        {/* Add circle icon — Figma asset (idle state only) */}
        {!inputActive && (
          <img src="/icons/phone/add-circle.svg" alt="" className="shrink-0" style={{ width: 17, height: 17 }} />
        )}

        {/* Input field — auto-expanding textarea */}
        <div
          className="flex-1 flex items-end gap-1.5"
          style={{
            ...(!inputActive ? {
              background: '#fff',
              border: '0.5px solid rgba(20,20,20,.1)',
              borderRadius: 11,
              padding: '7px 11px',
              boxShadow: '0 0 8px rgba(20,20,20,.04)',
              minHeight: 33,
            } : {}),
          }}
        >
          <textarea
            ref={appTextareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              // Auto-resize
              const ta = e.target;
              ta.style.height = 'auto';
              ta.style.height = Math.min(ta.scrollHeight, 90) + 'px';
            }}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
            placeholder="给点点发消息..."
            rows={1}
            className="flex-1 min-w-0 border-none bg-transparent outline-none resize-none"
            style={{
              fontSize: 11.2,
              lineHeight: '18px',
              color: '#141414',
              letterSpacing: 0.22,
              fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
              padding: inputActive ? '4px 0' : '0',
              maxHeight: 90,
              overflowY: 'auto',
            }}
          />
          {input.trim() && (
            <button
              onClick={handleSubmit}
              className="shrink-0 flex items-center justify-center mb-[2px]"
              style={{
                width: 22, height: 22, borderRadius: '50%',
                background: 'rgba(79,207,188,.95)', border: 'none', cursor: 'pointer',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 13 13" fill="none">
                <path d="M6.5 11V2M6.5 2L3 5.5M6.5 2l3.5 3.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          )}
        </div>

        {/* Right icons: message_menu + camera — Figma assets (idle state only) */}
        {!inputActive && (
          <div className="flex items-center gap-[8px]">
            <img src="/icons/phone/message-menu.svg" alt="" className="shrink-0" style={{ width: 17, height: 17 }} />
            <img src="/icons/phone/camera.svg" alt="" className="shrink-0" style={{ width: 17, height: 15 }} />
          </div>
        )}
      </div>

      {/* Home bar + AI watermark */}
      <div className="flex flex-col items-center" style={{ height: 26, paddingTop: 2 }}>
        <span style={{
          fontSize: 6.3,
          color: 'rgba(20,20,20,.09)',
          letterSpacing: 0.2,
          fontFamily: "var(--dd-font, 'PingFang SC', sans-serif)",
          textShadow: '0 0.1px 0.1px white',
        }}>
          内容由 AI 生成
        </span>
        <div style={{
          width: 96, height: 3.5,
          background: 'rgba(0,0,0,.12)',
          borderRadius: 2,
          marginTop: 4,
        }} />
      </div>
    </div>
  );

  const handleExit = () => {
    useUIStore.getState().setTestingSkill(null);
  };
  const setPreviewMode = useUIStore((s) => s.setPreviewMode);

  return (
    <div className="flex flex-col h-full border-l border-dd-border">
      {/* Preview area */}
      <div className={`flex-1 flex flex-col min-h-0`}
        style={isApp ? { background: '#e8e8e8' } : {}}
      >
        {/* Top bar: ❌ + App/PC toggle */}
        <div className="shrink-0 flex items-center justify-between px-3 py-2">
          <button
            onClick={handleExit}
            className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
            title="关闭"
          >
            <X size={16} />
          </button>
          <div
            className="relative flex items-center rounded-lg p-0.5"
            style={{ background: isApp ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.04)' }}
          >
            <div
              className="absolute top-0.5 h-[calc(100%-4px)] rounded-md bg-white shadow-sm transition-all duration-300 ease-in-out"
              style={{ width: 'calc(50% - 2px)', left: isApp ? 2 : 'calc(50%)' }}
            />
            <button
              onClick={() => setPreviewMode('app')}
              className={`relative z-[1] flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors duration-200
                ${isApp ? 'text-dd-text' : 'text-dd-text-tertiary hover:text-dd-text-secondary'}`}
            >
              <Smartphone size={13} />
              App
            </button>
            <button
              onClick={() => setPreviewMode('pc')}
              className={`relative z-[1] flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors duration-200
                ${!isApp ? 'text-dd-text' : 'text-dd-text-tertiary hover:text-dd-text-secondary'}`}
            >
              <Monitor size={13} />
              PC
            </button>
          </div>
          <button
            onClick={() => setMessages([])}
            className="p-1.5 rounded-lg text-dd-text-tertiary hover:text-dd-text hover:bg-black/[0.04] transition-colors"
            title="清空对话"
          >
            <Trash2 size={15} />
          </button>
        </div>

        {isApp ? (
          /* ── App mode: phone shell ── */
          <div className="flex-1 flex items-center justify-center min-h-0 overflow-hidden">
            <PhoneShell>
              {chatMessages}
              {appInputBar}
            </PhoneShell>
          </div>
        ) : (
          /* ── PC mode: full-width chat ── */
          <>
            <div style={{ height: 40 }} />
            {chatMessages}
            <ChatInput
              input={input}
              setInput={setInput}
              onSubmit={(_skills, _options) => { handleSubmit(); }}
              isLoading={isLoading}
            />
          </>
        )}
      </div>

      {/* Typing dot animation for app mode */}
      <style jsx global>{`
        @keyframes typing-dot {
          0%,65%,100% { transform:translateY(0); opacity:.3; }
          32%          { transform:translateY(-6px); opacity:1; }
        }
        .phone-shell-container {
          container-type: size;
        }
        @container (max-height: 700px) {
          .phone-shell-frame {
            transform: translateZ(0) scale(0.82);
            transform-origin: center center;
          }
        }
        @container (max-height: 600px) {
          .phone-shell-frame {
            transform: translateZ(0) scale(0.7);
            transform-origin: center center;
          }
        }
      `}</style>
    </div>
  );
}
