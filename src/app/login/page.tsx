'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await signIn('credentials', {
      username,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError('用户名或密码错误');
    } else {
      router.push('/');
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-[360px] px-6">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3 mb-10">
          <Image src="/dots.svg" alt="点点" width={48} height={48} />
          <h1 className="text-xl font-semibold text-[#1a1a1a]">点点经验包</h1>
          <p className="text-sm text-[rgba(20,20,20,0.5)]">登录以继续</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="用户名"
              autoComplete="username"
              className="w-full px-4 py-3 rounded-xl bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[14px] text-[#1a1a1a] placeholder:text-[rgba(20,20,20,0.32)] outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.25)]"
            />
          </div>
          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="密码"
              autoComplete="current-password"
              className="w-full px-4 py-3 rounded-xl bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[14px] text-[#1a1a1a] placeholder:text-[rgba(20,20,20,0.32)] outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.25)]"
            />
          </div>

          {error && (
            <p className="text-[13px] text-red-500 text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !username || !password}
            className="w-full py-3 rounded-xl text-[14px] font-medium text-white bg-[#4fcfbc] hover:bg-[#38b09e] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 active:scale-[0.98]"
          >
            {loading ? '登录中...' : '登录'}
          </button>
        </form>
      </div>
    </div>
  );
}
