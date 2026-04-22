'use client';

import { useState } from 'react';
import { Play, Loader2 } from 'lucide-react';

interface Props {
  skillId: string;
}

export function SkillRunButton({ skillId }: Props) {
  const [running, setRunning] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    // TODO: integrate with actual skill runner
    setTimeout(() => setRunning(false), 2000);
  };

  return (
    <button
      onClick={handleRun}
      disabled={running}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 active:scale-[0.98] shrink-0
        ${running
          ? 'bg-dd-border text-dd-text-tertiary cursor-wait'
          : 'bg-dd-accent text-white hover:bg-dd-accent-hover'
        }`}
    >
      {running ? (
        <>
          <Loader2 width={14} height={14} className="animate-spin" />
          运行中...
        </>
      ) : (
        <>
          <Play width={14} height={14} strokeWidth={2.5} />
          运行
        </>
      )}
    </button>
  );
}
