import type { UIMessage } from '@ai-sdk/react';

type StoredParts = UIMessage['parts'];

interface StoredMessageLike {
  id: string;
  role: string;
  content: string;
  parts?: unknown;
}

export function serializeMessageParts(parts: StoredParts | undefined): string | null {
  if (!parts || parts.length === 0) {
    return null;
  }

  return JSON.stringify(parts);
}

export function parseMessageParts(parts: unknown): StoredParts | null {
  if (Array.isArray(parts)) {
    return parts as StoredParts;
  }

  if (typeof parts !== 'string' || parts.trim() === '') {
    return null;
  }

  try {
    const parsed = JSON.parse(parts);
    return Array.isArray(parsed) ? parsed as StoredParts : null;
  } catch {
    return null;
  }
}

export function normalizeStoredMessage<T extends StoredMessageLike>(message: T): Omit<T, 'parts'> & { parts: StoredParts | null } {
  return {
    ...message,
    parts: parseMessageParts(message.parts),
  };
}

export function toUIMessage(message: StoredMessageLike): UIMessage {
  const parts = parseMessageParts(message.parts);

  return {
    id: message.id,
    role: message.role as UIMessage['role'],
    parts: parts && parts.length > 0
      ? parts
      : message.content
        ? [{ type: 'text', text: message.content }]
        : [],
  };
}
