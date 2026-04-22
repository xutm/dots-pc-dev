'use client';

interface ConfirmDialogProps {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  confirmLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: 'danger' | 'default';
}

export function ConfirmDialog({
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  confirmLoading,
  onConfirm,
  onCancel,
  variant = 'danger',
}: ConfirmDialogProps) {
  const confirmClass =
    variant === 'danger'
      ? 'text-white bg-red-500 hover:bg-red-600 disabled:opacity-50'
      : 'text-white bg-dd-accent hover:bg-dd-accent-hover disabled:opacity-50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20" onClick={onCancel}>
      <div
        className="bg-white rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.12)] w-[320px] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[16px] font-semibold text-dd-text mb-2">{title}</h3>
        {description && (
          <p className="text-[14px] text-dd-text-secondary leading-5 mb-6">{description}</p>
        )}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-[14px] font-medium text-dd-text-secondary hover:bg-black/[0.04] transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmLoading}
            className={`px-4 py-2 rounded-lg text-[14px] font-medium transition-colors ${confirmClass}`}
          >
            {confirmLoading ? '处理中...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
