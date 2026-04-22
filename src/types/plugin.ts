export interface PluginParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

export interface PluginApi {
  name: string;
  type: 'tool' | 'http' | 'sdk';
  description: string;
  route?: string;
  params: PluginParam[];
}

export interface PluginFunction {
  name: string;
  description: string;
}

export interface PluginSummary {
  id: string;
  name: string;
  description: string;
  icon: string;
  iconBg: string;
  capabilities: string[];
  section: 'official' | 'third-party';
  enabled?: boolean;
  vendor?: string;
  docsUrl?: string;
}

export interface PluginDetail extends PluginSummary {
  overview: string;
  functions: PluginFunction[];
  apis: PluginApi[];
}
