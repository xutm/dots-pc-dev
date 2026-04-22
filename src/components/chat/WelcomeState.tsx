'use client';

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';

const CHAT_SLOGANS = [
  '解决生活中的每一件小事',
  '帮你省下时间，多陪陪家人',
  '复杂的事情，交给点点就好',
  '让每一天都多出一小时',
  '你的生活助理，随时待命',
];

const SKILL_SLOGANS = [
  '分享你的经验，帮助更多人',
  '把你的专业变成一个经验包',
  '让知识流动起来',
  '你的经验，值得被更多人看到',
  '创造一次，帮助无数次',
];

interface Props {
  isSkillMode?: boolean;
}

export function WelcomeState({ isSkillMode = false }: Props) {
  const slogans = isSkillMode ? SKILL_SLOGANS : CHAT_SLOGANS;
  const title = isSkillMode ? '创作经验包' : '点点';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<'in' | 'stay' | 'out'>('stay');
  const [mounted, setMounted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const durations = { in: 500, stay: 2500, out: 500 };

    timerRef.current = setTimeout(() => {
      if (phase === 'in') {
        setPhase('stay');
      } else if (phase === 'stay') {
        setPhase('out');
      } else {
        setCurrentIndex((prev) => (prev + 1) % slogans.length);
        setPhase('in');
      }
    }, durations[phase]);

    return () => clearTimeout(timerRef.current);
  }, [phase, mounted, slogans.length]);

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <Image src="/dots.svg" alt="点点" width={56} height={56} />

      <h1 className="text-2xl font-semibold text-dd-text tracking-wide">
        {title}
      </h1>

      <div className="h-6 overflow-hidden relative">
        <p
          className="text-sm text-dd-text-secondary tracking-wide text-center transition-all duration-500 ease-in-out"
          style={{
            transform: phase === 'out' ? 'translateY(-100%)' : 'translateY(0)',
            opacity: phase === 'out' ? 0 : 1,
            ...(mounted && phase === 'in' ? { animation: 'slogan-flip-in 0.5s ease-out forwards' } : {}),
          }}
        >
          {slogans[currentIndex]}
        </p>
      </div>
    </div>
  );
}
