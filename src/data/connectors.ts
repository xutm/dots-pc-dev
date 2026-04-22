import { OFFICIAL_PLUGIN_CATALOG, THIRD_PARTY_PLUGIN_CATALOG } from '@/lib/plugins/catalog';

export interface Connector {
  id: string;
  icon: string;
  iconBg: string;
  name: string;
  description: string;
  capabilities: string[];
  enabled: boolean;
}

export const OFFICIAL_CONNECTORS: Connector[] = OFFICIAL_PLUGIN_CATALOG.map((plugin) => ({
  id: plugin.id,
  icon: plugin.icon,
  iconBg: plugin.iconBg,
  name: plugin.name,
  description: plugin.description,
  capabilities: plugin.capabilities,
  enabled: !!plugin.enabled,
}));

export const THIRD_PARTY_CONNECTORS: Connector[] = THIRD_PARTY_PLUGIN_CATALOG.map((plugin) => ({
  id: plugin.id,
  icon: plugin.icon,
  iconBg: plugin.iconBg,
  name: plugin.name,
  description: plugin.description,
  capabilities: plugin.capabilities,
  enabled: !!plugin.enabled,
}));

export const ALL_CONNECTORS: Connector[] = [...OFFICIAL_CONNECTORS, ...THIRD_PARTY_CONNECTORS];
