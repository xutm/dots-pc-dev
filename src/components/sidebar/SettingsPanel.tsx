'use client';

import { useState, useEffect, useRef } from 'react';
import { Settings, ChevronRight, Download, LogOut, HelpCircle, Shield } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { useUIStore } from '@/store/uiStore';

function LogoutConfirmDialog({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20" onClick={onCancel}>
      <div
        className="bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] w-[320px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[16px] font-semibold text-dd-text mb-2">确定要退出登录吗？</h3>
        <p className="text-[14px] text-dd-text-secondary leading-5 mb-6">退出后你需要重新登录后方可继续对话</p>
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-[14px] font-medium text-dd-text-secondary hover:bg-black/[0.04] transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-[14px] font-medium text-white bg-red-500 hover:bg-red-600 transition-colors"
          >
            退出
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  sidebarWidth: number;
  userEmail?: string;
}

export function SettingsPanel({ open, onClose, sidebarWidth, userEmail }: SettingsPanelProps) {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Reset state when panel closes
  useEffect(() => {
    if (!open) {
      setShowLogoutConfirm(false);
      setShowQrCode(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const timer = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleLogout = async () => {
    await signOut({ redirect: true, callbackUrl: '/login' });
  };

  const panelWidth = sidebarWidth - 20;

  return (
    <>
      <div
        ref={panelRef}
        className="fixed z-50 bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.12)] border border-black/[0.06] py-2 overflow-visible"
        style={{
          left: 10,
          bottom: 62,
          width: panelWidth,
        }}
      >
        {/* User profile */}
        <div className="px-4 py-3 flex items-center gap-3">
          <img
            src="/my-notion-face-portrait.PNG"
            alt="里光"
            className="w-8 h-8 rounded-full shrink-0 object-cover"
          />
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold text-dd-text truncate">里光</div>
            <div className="text-[12px] text-dd-text-tertiary truncate">{userEmail || 'dots@dots.app'}</div>
          </div>
        </div>

        <div className="mx-3 h-px bg-black/[0.06]" />

        {/* Menu items */}
        <div className="py-1">
          <button
            onClick={() => { onClose(); }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-[14px] text-dd-text hover:bg-black/[0.03] transition-colors"
          >
            <Settings size={16} className="text-dd-text-tertiary shrink-0" />
            <span>设置</span>
          </button>

          <div
            className="relative"
            onMouseEnter={() => setShowQrCode(true)}
            onMouseLeave={() => setShowQrCode(false)}
          >
            <button className="flex items-center gap-3 w-full px-4 py-2.5 text-[14px] text-dd-text hover:bg-black/[0.03] transition-colors">
              <Download size={16} className="text-dd-text-tertiary shrink-0" />
              <span className="flex-1 text-left">下载移动端</span>
              <ChevronRight size={14} className="text-dd-text-tertiary" />
            </button>

            {showQrCode && (
              <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-black/[0.06] p-4">
                <div className="w-[120px] h-[120px] bg-[#f5f5f5] rounded-xl flex items-center justify-center text-dd-text-tertiary text-[12px]">
                  商店二维码
                </div>
                <p className="text-[11px] text-dd-text-secondary text-center mt-2">扫码下载点点 App</p>
              </div>
            )}
          </div>

          <button className="flex items-center gap-3 w-full px-4 py-2.5 text-[14px] text-dd-text hover:bg-black/[0.03] transition-colors">
            <HelpCircle size={16} className="text-dd-text-tertiary shrink-0" />
            <span className="flex-1 text-left">帮助</span>
            <ChevronRight size={14} className="text-dd-text-tertiary" />
          </button>
        </div>

        <div className="mx-3 h-px bg-black/[0.06]" />

        {/* Admin */}
        <div className="py-1">
          <button
            onClick={() => { onClose(); useUIStore.getState().setTopMode('admin'); }}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-[14px] text-dd-text hover:bg-black/[0.03] transition-colors"
          >
            <Shield size={16} className="text-dd-text-tertiary shrink-0" />
            <span>管理后台</span>
          </button>
        </div>

        <div className="mx-3 h-px bg-black/[0.06]" />

        {/* Logout */}
        <div className="py-1">
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="flex items-center gap-3 w-full px-4 py-2.5 text-[14px] text-dd-text hover:bg-black/[0.03] transition-colors"
          >
            <LogOut size={16} className="text-dd-text-tertiary shrink-0" />
            <span>退出登录</span>
          </button>
        </div>
      </div>

      {showLogoutConfirm && (
        <LogoutConfirmDialog
          onConfirm={handleLogout}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      )}
    </>
  );
}
