'use client';

export function TypingIndicator() {
  return (
    <div className="bubble-enter">
      <div className="inline-flex items-center gap-1.5 text-[14px] text-dd-text-secondary">
        <span className="thinking-shimmer">思考中</span>
      </div>
    </div>
  );
}
