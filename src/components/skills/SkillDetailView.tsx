'use client';

import { Eye, Code } from 'lucide-react';
import type { SkillMeta } from '@/types/skill';
import { SkillRunButton } from './SkillRunButton';

interface Props {
  skill: SkillMeta | null;
  selectedFile: string;
}

const FILE_CONTENTS: Record<string, Record<string, string>> = {
  'schengen-itinerary': {
    'SKILL.md': `---
name: 申根签行程单生成
id: schengen-itinerary
category: 旅行
description: 根据你的旅行计划自动生成符合申根签证要求的行程单
triggers:
  - 申根
  - 行程单
  - 签证行程
author: Official
icon: plane
---

# 申根签行程单生成

根据用户提供的旅行计划，自动生成符合申根签证要求的行程单。

## 功能

1. **行程规划**：根据目的地和天数自动安排每日行程
2. **酒店推荐**：根据目的地推荐合适的住宿
3. **交通安排**：规划城市间交通方式和时间
4. **签证要求**：确保行程单符合使馆要求格式

## 使用方式

直接告诉我你的旅行计划：
- 目的地国家和城市
- 旅行天数
- 预算范围
- 特殊需求（如商务/旅游）`,
    'prompt.txt': `你是一个专业的申根签证行程单生成助手。

用户会提供旅行计划，你需要：
1. 根据目的地和天数生成每日详细行程
2. 包含酒店名称、地址（使用真实存在的酒店）
3. 包含交通方式和预计时间
4. 包含每日主要活动和景点
5. 确保格式符合申根签证申请要求

输出格式应为结构化表格，包含：日期、城市、住宿、交通、主要活动`,
    'LICENSE.txt': 'MIT License\n\nCopyright (c) 2024 DotsSkills\n\nPermission is hereby granted, free of charge...',
  },
  'rental-contract-check': {
    'SKILL.md': `---
name: 租房合同检查
id: rental-contract-check
category: 生活
description: 检查租房合同中的风险条款，识别不合理条款
triggers:
  - 租房
  - 合同
  - 租约
author: Official
icon: house
---

# 租房合同检查

帮助租户检查租房合同中的潜在风险条款。

## 检查项目

- 押金退还条件
- 提前解约条款
- 维修责任划分
- 涨租限制
- 转租权利
- 违约金比例`,
    'prompt.txt': `你是一个专业的租房合同审查助手。

请检查用户提供的租房合同，重点关注以下方面：
1. 押金条款：退还条件是否明确、合理
2. 租期和续约：是否有不合理的锁定期
3. 解约条款：提前退租的条件和违约金
4. 维修责任：房东和租户的维修义务划分
5. 涨租限制：是否有涨租上限保护
6. 其他风险：霸王条款、模糊表述

对每个风险点给出：风险等级（高/中/低）、具体条款引用、修改建议`,
    'checklist.json': JSON.stringify({
      categories: [
        { name: '押金条款', items: ['押金金额', '退还条件', '退还时限'] },
        { name: '租期条款', items: ['起止日期', '续约条件', '提前解约'] },
        { name: '费用条款', items: ['租金支付方式', '物业费', '水电费'] },
        { name: '维修条款', items: ['房东维修义务', '租户维修义务', '紧急维修'] },
      ],
    }, null, 2),
  },
  'gift-recommendation': {
    'SKILL.md': `---
name: 礼物推荐
id: gift-recommendation
category: 购物
description: 根据场景、对象、预算推荐合适的礼物
triggers:
  - 礼物
  - 送礼
  - 生日礼物
author: Official
icon: gift
---

# 礼物推荐

根据送礼场景和预算，提供个性化的礼物推荐。

## 支持的场景

- 生日礼物
- 纪念日礼物
- 节日礼物（情人节、圣诞节等）
- 感谢礼物
- 乔迁礼物`,
    'prompt.txt': `你是一个贴心的礼物推荐助手。

根据用户的需求推荐礼物，需要了解：
1. 送礼对象（关系、年龄、性别、兴趣）
2. 送礼场景（生日、纪念日、节日等）
3. 预算范围
4. 特殊要求

每个推荐包含：
- 礼物名称和描述
- 预估价格
- 推荐理由
- 购买建议
- 创意包装/送礼方式`,
  },
  'meal-planner': {
    'SKILL.md': `---
name: 每周菜单规划
id: meal-planner
category: 生活
description: 根据饮食偏好和营养需求，生成一周菜单及购物清单
triggers:
  - 菜单
  - 做饭
  - 食谱
author: Official
icon: salad
---

# 每周菜单规划

智能规划一周三餐，营养均衡，附带购物清单。`,
    'prompt.txt': '你是一个营养师助手，根据用户的饮食偏好和营养需求生成一周菜单。',
  },
  'resume-polish': {
    'SKILL.md': `---
name: 简历优化
id: resume-polish
category: 职场
description: 分析并优化简历内容，针对目标职位调整关键词和表达
triggers:
  - 简历
  - 求职
  - CV
author: Official
icon: document
---

# 简历优化

分析简历内容，优化表达，提升求职竞争力。`,
    'prompt.txt': '你是一个专业的简历优化顾问，帮助用户优化简历内容和格式。',
  },
};

export function SkillDetailView({ skill, selectedFile }: Props) {
  if (!skill) {
    return (
      <div className="flex-1 flex items-center justify-center text-dd-text-tertiary text-sm">
        选择一个经验包查看详情
      </div>
    );
  }

  const content = FILE_CONTENTS[skill.id]?.[selectedFile] || '// 文件内容加载中...';

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-white">
      {/* Header */}
      <div className="flex items-start justify-between px-6 py-5 border-b border-dd-border">
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-dd-text mb-2">{skill.name}</h2>
          <div className="flex items-center gap-6 text-[12px] text-dd-text-secondary mb-3">
            <div>
              <span className="text-dd-text-tertiary">添加者</span>{' '}
              <span className="font-medium text-dd-text">{skill.author}</span>
            </div>
            <div>
              <span className="text-dd-text-tertiary">分类</span>{' '}
              <span className="font-medium text-dd-text">{skill.category}</span>
            </div>
          </div>
          <div className="text-[12px] text-dd-text-tertiary mb-1">
            描述
          </div>
          <p className="text-[13px] text-dd-text-secondary leading-5 max-w-2xl">
            {skill.description}
          </p>
        </div>

        <SkillRunButton skillId={skill.id} />
      </div>

      {/* File content */}
      <div className="flex-1 overflow-auto px-6 py-5">
        <div className="rounded-2xl border border-dd-border bg-[#fafafa] overflow-hidden">
          {/* File header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-dd-border bg-white">
            <span className="text-[12px] font-medium text-dd-text-secondary">
              {selectedFile}
            </span>
            <div className="flex items-center gap-1">
              <button className="p-1 rounded hover:bg-black/5 text-dd-text-tertiary transition-colors" title="预览">
                <Eye width={14} height={14} />
              </button>
              <button className="p-1 rounded hover:bg-black/5 text-dd-text-tertiary transition-colors" title="代码">
                <Code width={14} height={14} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            <pre className="text-[13px] leading-6 text-dd-text whitespace-pre-wrap break-words font-[var(--dd-font)]">
              {content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
