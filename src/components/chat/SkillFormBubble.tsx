'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';

interface FormField {
  id: string;
  type: 'text' | 'select' | 'multi-select' | 'date' | 'number' | 'textarea';
  label: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  defaultValue?: string;
}

interface FormSchema {
  title: string;
  description?: string;
  fields: FormField[];
  submitText?: string;
}

interface Props {
  schema: FormSchema;
  onSubmit: (text: string) => void;
  submitted?: boolean;
}

export function SkillFormBubble({ schema, onSubmit, submitted = false }: Props) {
  const [values, setValues] = useState<Record<string, string | string[]>>(() => {
    const initial: Record<string, string | string[]> = {};
    for (const field of schema.fields) {
      if (field.type === 'multi-select') {
        initial[field.id] = [];
      } else {
        initial[field.id] = field.defaultValue || '';
      }
    }
    return initial;
  });

  const handleChange = (fieldId: string, value: string | string[]) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const toggleMultiSelect = (fieldId: string, option: string) => {
    setValues((prev) => {
      const current = (prev[fieldId] as string[]) || [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [fieldId]: next };
    });
  };

  const handleSubmit = () => {
    // Format values into a readable message
    const lines: string[] = [];
    for (const field of schema.fields) {
      const val = values[field.id];
      if (!val || (Array.isArray(val) && val.length === 0)) continue;
      const display = Array.isArray(val) ? val.join('、') : val;
      lines.push(`${field.label}：${display}`);
    }
    if (lines.length === 0) return;
    onSubmit(lines.join('\n'));
  };

  const hasRequiredEmpty = schema.fields.some((f) => {
    if (!f.required) return false;
    const val = values[f.id];
    return !val || (Array.isArray(val) && val.length === 0);
  });

  return (
    <div className="my-3 rounded-2xl border border-[rgba(0,0,0,0.08)] bg-white overflow-hidden max-w-[480px]">
      {/* Header */}
      <div className="px-5 pt-5 pb-3">
        <h3 className="text-[15px] font-semibold text-dd-text">{schema.title}</h3>
        {schema.description && (
          <p className="text-[12px] text-dd-text-tertiary mt-1">{schema.description}</p>
        )}
      </div>

      {/* Fields */}
      <div className="px-5 pb-4 flex flex-col gap-3.5">
        {schema.fields.map((field) => (
          <div key={field.id}>
            <label className="text-[12px] font-medium text-dd-text-secondary mb-1.5 block">
              {field.label}
              {field.required && <span className="text-red-400 ml-0.5">*</span>}
            </label>

            {field.type === 'text' && (
              <input
                type="text"
                value={(values[field.id] as string) || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                placeholder={field.placeholder}
                disabled={submitted}
                className="w-full px-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)] disabled:opacity-60"
              />
            )}

            {field.type === 'number' && (
              <input
                type="number"
                value={(values[field.id] as string) || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                placeholder={field.placeholder}
                disabled={submitted}
                className="w-full px-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)] disabled:opacity-60"
              />
            )}

            {field.type === 'date' && (
              <input
                type="date"
                value={(values[field.id] as string) || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                disabled={submitted}
                className="w-full px-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)] disabled:opacity-60"
              />
            )}

            {field.type === 'textarea' && (
              <textarea
                value={(values[field.id] as string) || ''}
                onChange={(e) => handleChange(field.id, e.target.value)}
                placeholder={field.placeholder}
                rows={3}
                disabled={submitted}
                className="w-full px-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none resize-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)] disabled:opacity-60"
              />
            )}

            {field.type === 'select' && field.options && (
              <div className="flex flex-wrap gap-1.5">
                {field.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => !submitted && handleChange(field.id, opt)}
                    disabled={submitted}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 border
                      ${values[field.id] === opt
                        ? 'bg-dd-accent/10 border-dd-accent/30 text-dd-accent-dark'
                        : 'bg-[#f5f5f5] border-[rgba(0,0,0,0.06)] text-dd-text-secondary hover:bg-[#f0f0f0]'
                      } disabled:opacity-60`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {field.type === 'multi-select' && field.options && (
              <div className="flex flex-wrap gap-1.5">
                {field.options.map((opt) => {
                  const selected = ((values[field.id] as string[]) || []).includes(opt);
                  return (
                    <button
                      key={opt}
                      onClick={() => !submitted && toggleMultiSelect(field.id, opt)}
                      disabled={submitted}
                      className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all duration-150 border
                        ${selected
                          ? 'bg-dd-accent/10 border-dd-accent/30 text-dd-accent-dark'
                          : 'bg-[#f5f5f5] border-[rgba(0,0,0,0.06)] text-dd-text-secondary hover:bg-[#f0f0f0]'
                        } disabled:opacity-60`}
                    >
                      {selected && (
                        <Check width={10} height={10} strokeWidth={3} className="inline mr-1 -mt-0.5" />
                      )}
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Submit */}
      <div className="px-5 pb-5">
        {submitted ? (
          <div className="text-[12px] text-dd-accent font-medium text-center py-2">
            已提交
          </div>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={hasRequiredEmpty}
            className="w-full py-2.5 rounded-xl text-[14px] font-medium bg-dd-accent text-white hover:bg-dd-accent-hover transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {schema.submitText || '提交'}
          </button>
        )}
      </div>
    </div>
  );
}
