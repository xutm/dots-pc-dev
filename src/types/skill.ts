export interface SkillMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  author: string;
  triggers: string[];
}

export interface SkillFile {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: SkillFile[];
}

export interface Skill extends SkillMeta {
  files: SkillFile[];
  prompt?: string;
}
