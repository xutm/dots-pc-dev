'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ExternalLink, Search } from 'lucide-react';
import {
  OFFICIAL_PLUGIN_CATALOG,
  PLUGIN_CATALOG,
  THIRD_PARTY_PLUGIN_CATALOG,
  getPluginById,
} from '@/lib/plugins/catalog';
import type { PluginDetail, PluginSummary } from '@/types/plugin';

function isEmojiIcon(icon: string) {
  return !icon.startsWith('/');
}

function PluginIcon({
  icon,
  iconBg,
  name,
  size = 40,
  textSize = 'text-xl',
}: {
  icon: string;
  iconBg: string;
  name: string;
  size?: number;
  textSize?: string;
}) {
  return (
    <div
      className="rounded-xl flex items-center justify-center shrink-0"
      style={{ width: size, height: size, backgroundColor: iconBg }}
    >
      {isEmojiIcon(icon) ? (
        <span className={textSize} aria-label={name}>{icon}</span>
      ) : (
        <Image
          src={icon}
          alt={name}
          width={Math.round(size * 0.6)}
          height={Math.round(size * 0.6)}
          className="brightness-0 invert"
        />
      )}
    </div>
  );
}

function PluginCard({
  plugin,
  onOpen,
}: {
  plugin: PluginSummary;
  onOpen: (plugin: PluginSummary) => void;
}) {
  return (
    <button
      onClick={() => onOpen(plugin)}
      className="w-full flex items-start gap-3.5 p-4 rounded-xl border border-[rgba(0,0,0,0.06)] hover:border-[rgba(0,0,0,0.1)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 text-left"
    >
      <PluginIcon icon={plugin.icon} iconBg={plugin.iconBg} name={plugin.name} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1 gap-2">
          <div className="min-w-0">
            <div className="text-[14px] font-medium text-dd-text truncate">{plugin.name}</div>
            <div className="text-[11px] text-dd-text-tertiary mt-0.5">
              {plugin.vendor || (plugin.section === 'official' ? '官方' : '第三方')}
            </div>
          </div>
          <span
            className={`text-[12px] px-2.5 py-1 rounded-md font-medium shrink-0 ${
              plugin.enabled
                ? 'bg-dd-accent/10 text-[var(--dd-accent-dark)]'
                : 'bg-[#f0f0f0] text-dd-text-tertiary'
            }`}
          >
            {plugin.enabled ? '已启用' : '未启用'}
          </span>
        </div>
        <p className="text-[12px] text-dd-text-secondary mb-2 line-clamp-2">{plugin.description}</p>
        <div className="flex flex-wrap gap-1.5">
          {plugin.capabilities.map((cap) => (
            <span
              key={cap}
              className="text-[11px] px-2 py-0.5 rounded-md bg-[#f5f5f5] text-dd-text-tertiary"
            >
              {cap}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}

function ApiTable({ plugin }: { plugin: PluginDetail }) {
  return (
    <div className="space-y-4">
      {plugin.apis.map((api) => (
        <div
          key={`${api.name}-${api.route || api.description}`}
          className="rounded-2xl border border-dd-border bg-[#fafafa] overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-dd-border bg-white">
            <span className="text-[13px] font-medium text-dd-text">{api.name}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/[0.04] text-dd-text-tertiary uppercase">
              {api.type}
            </span>
            {api.route && (
              <code className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFF7E8] text-[#9A6700]">
                {api.route}
              </code>
            )}
          </div>
          <div className="px-4 py-3">
            <p className="text-[12px] text-dd-text-secondary leading-5">{api.description}</p>
            {api.params.length > 0 ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-dd-border bg-white">
                <table className="w-full text-left">
                  <thead className="bg-black/[0.02] text-[11px] text-dd-text-tertiary">
                    <tr>
                      <th className="px-3 py-2 font-medium">参数</th>
                      <th className="px-3 py-2 font-medium">类型</th>
                      <th className="px-3 py-2 font-medium">必填</th>
                      <th className="px-3 py-2 font-medium">说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {api.params.map((param) => (
                      <tr
                        key={`${api.name}-${param.name}`}
                        className="border-t border-dd-border text-[12px] text-dd-text-secondary"
                      >
                        <td className="px-3 py-2.5 font-medium text-dd-text">{param.name}</td>
                        <td className="px-3 py-2.5">{param.type}</td>
                        <td className="px-3 py-2.5">{param.required ? '是' : '否'}</td>
                        <td className="px-3 py-2.5 leading-5">{param.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 text-[12px] text-dd-text-tertiary">这个 API 不需要额外参数。</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function PluginDetailPage({
  plugin,
  onBack,
}: {
  plugin: PluginDetail;
  onBack: () => void;
}) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-8 py-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[13px] text-dd-text-secondary hover:text-dd-text transition-colors mb-6"
        >
          <ArrowLeft size={15} />
          返回插件列表
        </button>

        <div className="rounded-2xl border border-dd-border bg-white overflow-hidden">
          <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-dd-border">
            <div className="flex items-start gap-3 min-w-0">
              <PluginIcon icon={plugin.icon} iconBg={plugin.iconBg} name={plugin.name} size={48} textSize="text-2xl" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold text-dd-text">{plugin.name}</h2>
                  <span className="text-[11px] px-1.5 py-0.5 rounded bg-black/[0.04] text-dd-text-tertiary">
                    {plugin.section === 'official' ? '官方' : '第三方'}
                  </span>
                  {plugin.enabled && (
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-dd-accent/10 text-dd-accent-dark">
                      默认启用
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[13px] text-dd-text-secondary leading-6 max-w-2xl">
                  {plugin.overview}
                </p>
              </div>
            </div>

            {plugin.docsUrl && (
              <a
                href={plugin.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium border border-[rgba(0,0,0,0.1)] text-dd-text-secondary hover:bg-black/[0.02] transition-colors"
              >
                相关文档
                <ExternalLink size={14} />
              </a>
            )}
          </div>

          <div className="px-6 py-5">
            <div className="grid grid-cols-4 gap-3 mb-6">
              <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
                <span className="text-[15px] font-semibold text-dd-text">
                  {plugin.vendor || 'Dots'}
                </span>
                <span className="text-[11px] text-dd-text-tertiary mt-0.5">创建者</span>
              </div>
              <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
                <span className="text-[15px] font-semibold text-dd-text">
                  {plugin.section === 'official' ? '官方' : '第三方'}
                </span>
                <span className="text-[11px] text-dd-text-tertiary mt-0.5">类型</span>
              </div>
              <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
                <span className="text-[15px] font-semibold text-dd-text">
                  {plugin.enabled ? '已启用' : '未启用'}
                </span>
                <span className="text-[11px] text-dd-text-tertiary mt-0.5">状态</span>
              </div>
              <div className="flex flex-col items-center py-3 rounded-xl bg-[#f5f5f5]">
                <span className="text-[15px] font-semibold text-dd-text">
                  {plugin.apis.length}
                </span>
                <span className="text-[11px] text-dd-text-tertiary mt-0.5">API 数量</span>
              </div>
            </div>

            <div className="mb-8">
              <div className="text-[12px] text-dd-text-tertiary mb-2">功能</div>
              <div className="px-1">
                {plugin.functions.map((item, index) => (
                  <div key={`${item.name}-${item.description}`} className="flex items-start gap-3 py-2.5">
                    <div className="w-5 shrink-0 text-[13px] font-medium text-dd-text">
                      {index + 1}.
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-dd-text">{item.name}</div>
                      <div className="text-[12px] text-dd-text-secondary leading-5 mt-1">
                        {item.description}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[12px] text-dd-text-tertiary mb-2">API 和参数</div>
              <ApiTable plugin={plugin} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function filterPlugins<T extends PluginSummary>(plugins: T[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return plugins;

  return plugins.filter((plugin) => {
    const haystack = [
      plugin.name,
      plugin.description,
      plugin.vendor || '',
      plugin.capabilities.join(' '),
    ].join('\n').toLowerCase();
    return haystack.includes(normalized);
  });
}

export function ConnectorsView() {
  const [selectedPluginId, setSelectedPluginId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const selectedPlugin = selectedPluginId ? getPluginById(selectedPluginId) : null;
  const officialPlugins = useMemo(() => filterPlugins(OFFICIAL_PLUGIN_CATALOG, query), [query]);
  const thirdPartyPlugins = useMemo(() => filterPlugins(THIRD_PARTY_PLUGIN_CATALOG, query), [query]);
  const totalCount = useMemo(() => filterPlugins(PLUGIN_CATALOG, query).length, [query]);

  if (selectedPlugin) {
    return <PluginDetailPage plugin={selectedPlugin} onBack={() => setSelectedPluginId(null)} />;
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-dd-text-tertiary" width={14} height={14} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索插件"
              className="w-[220px] pl-8 pr-3 py-2 rounded-lg bg-[#f5f5f5] border border-[rgba(0,0,0,0.06)] text-[13px] text-dd-text placeholder:text-dd-text-tertiary outline-none transition-all focus:border-[rgba(79,207,188,0.4)] focus:shadow-[0_0_0_2px_rgba(79,207,188,0.15)]"
            />
          </div>
          <div className="text-[12px] text-dd-text-tertiary">{totalCount} 个插件</div>
        </div>

        <div className="mb-8">
          <h1 className="text-[28px] font-bold text-dd-text mb-1.5">我的插件</h1>
          <p className="text-[14px] text-dd-text-secondary">
            查看当前插件的能力说明、适用场景以及 API 参数信息。
          </p>
        </div>

        <div className="mb-10">
          <div className="text-[13px] font-semibold text-dd-text-secondary mb-4 pb-2 border-b border-[rgba(0,0,0,0.06)]">
            官方
          </div>
          {officialPlugins.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {officialPlugins.map((plugin) => (
                <PluginCard
                  key={plugin.id}
                  plugin={plugin}
                  onOpen={(next) => setSelectedPluginId(next.id)}
                />
              ))}
            </div>
          ) : (
            <div className="text-[13px] text-dd-text-tertiary py-6">没有匹配的官方插件。</div>
          )}
        </div>

        <div>
          <div className="text-[13px] font-semibold text-dd-text-secondary mb-4 pb-2 border-b border-[rgba(0,0,0,0.06)]">
            第三方
          </div>
          {thirdPartyPlugins.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {thirdPartyPlugins.map((plugin) => (
                <PluginCard
                  key={plugin.id}
                  plugin={plugin}
                  onOpen={(next) => setSelectedPluginId(next.id)}
                />
              ))}
            </div>
          ) : (
            <div className="text-[13px] text-dd-text-tertiary py-6">没有匹配的第三方插件。</div>
          )}
        </div>
      </div>
    </div>
  );
}
