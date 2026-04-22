import type { PluginDetail } from '@/types/plugin';

export const OFFICIAL_PLUGIN_CATALOG: PluginDetail[] = [
  {
    id: 'xhs-search',
    name: '小红书搜索',
    description: '搜索小红书平台内容，适合做选题调研、口碑检索和内容线索发现。',
    overview: '这是当前产品里展示的官方内容搜索插件入口，聚焦小红书站内搜索场景，适合按关键词检索笔记、用户和商品线索。',
    icon: '/icons/xiaohongshu.svg',
    iconBg: '#FF2442',
    capabilities: ['关键词搜索', '用户搜索', '商品搜索'],
    section: 'official',
    enabled: true,
    vendor: 'Xiaohongshu',
    docsUrl: 'https://www.xiaohongshu.com',
    functions: [
      { name: '笔记检索', description: '按关键词搜索相关笔记，用于口碑、趋势和内容观察。' },
      { name: '用户检索', description: '按昵称或关键词搜索相关账号，用于达人发现和竞品研究。' },
      { name: '商品线索', description: '检索商品相关内容，用于消费决策和种草分析。' },
    ],
    apis: [
      {
        name: 'searchNotes',
        type: 'tool',
        description: '按关键词搜索小红书笔记。',
        params: [
          { name: 'query', type: 'string', required: true, description: '搜索关键词。' },
          { name: 'sort', type: 'string', required: false, description: '排序方式，如综合、最新、最热。' },
          { name: 'limit', type: 'number', required: false, description: '返回结果数量上限。' },
        ],
      },
      {
        name: 'searchUsers',
        type: 'tool',
        description: '按关键词搜索小红书用户。',
        params: [
          { name: 'keyword', type: 'string', required: true, description: '昵称或搜索词。' },
          { name: 'limit', type: 'number', required: false, description: '返回用户数量上限。' },
        ],
      },
      {
        name: 'searchGoods',
        type: 'tool',
        description: '按关键词搜索商品相关内容。',
        params: [
          { name: 'keyword', type: 'string', required: true, description: '商品关键词。' },
          { name: 'page', type: 'number', required: false, description: '分页页码。' },
          { name: 'limit', type: 'number', required: false, description: '每页结果数量。' },
        ],
      },
    ],
  },
  {
    id: 'xhs-note',
    name: '笔记信息',
    description: '获取小红书笔记详情，适合做内容拆解、评论分析和素材归档。',
    overview: '这个插件围绕单篇笔记工作，适合读取正文、媒体、评论和作者信息，便于对内容做进一步分析。',
    icon: '/icons/note.svg',
    iconBg: '#FF6B6B',
    capabilities: ['笔记图片/视频获取', '作者信息获取', '评论获取'],
    section: 'official',
    enabled: true,
    vendor: 'Xiaohongshu',
    docsUrl: 'https://www.xiaohongshu.com',
    functions: [
      { name: '详情读取', description: '返回标题、正文、发布时间等基础信息。' },
      { name: '媒体提取', description: '读取图片或视频资源，方便归档和二次处理。' },
      { name: '评论抓取', description: '抓取评论内容，用于情绪和观点分析。' },
    ],
    apis: [
      {
        name: 'getNoteDetail',
        type: 'tool',
        description: '读取指定笔记的详情信息。',
        params: [
          { name: 'noteId', type: 'string', required: true, description: '目标笔记 ID。' },
          { name: 'includeComments', type: 'boolean', required: false, description: '是否同时返回评论。' },
          { name: 'commentLimit', type: 'number', required: false, description: '评论数量上限。' },
        ],
      },
      {
        name: 'getNoteMedia',
        type: 'tool',
        description: '读取笔记中的图片或视频资源。',
        params: [
          { name: 'noteId', type: 'string', required: true, description: '目标笔记 ID。' },
          { name: 'quality', type: 'string', required: false, description: '媒体清晰度偏好。' },
        ],
      },
    ],
  },
  {
    id: 'xhs-user',
    name: '用户信息',
    description: '获取用户相关数据，适合做账号画像、主页分析和作品跟踪。',
    overview: '这个插件围绕用户实体工作，适合读取主页信息、作品列表和账号画像，用于达人跟踪和竞品研究。',
    icon: '/icons/user.svg',
    iconBg: '#FF8A65',
    capabilities: ['关注列表获取', '收藏夹获取', '个人主页信息'],
    section: 'official',
    enabled: false,
    vendor: 'Xiaohongshu',
    docsUrl: 'https://www.xiaohongshu.com',
    functions: [
      { name: '主页读取', description: '获取头像、昵称、简介和基础统计信息。' },
      { name: '作品枚举', description: '分页读取用户发布的笔记列表。' },
      { name: '账号画像', description: '结合内容和统计信息输出基础画像。' },
    ],
    apis: [
      {
        name: 'getUserProfile',
        type: 'tool',
        description: '读取用户基础信息。',
        params: [
          { name: 'userId', type: 'string', required: true, description: '目标用户 ID。' },
        ],
      },
      {
        name: 'listUserNotes',
        type: 'tool',
        description: '分页读取用户发布的笔记列表。',
        params: [
          { name: 'userId', type: 'string', required: true, description: '目标用户 ID。' },
          { name: 'cursor', type: 'string', required: false, description: '翻页游标。' },
          { name: 'limit', type: 'number', required: false, description: '单次返回数量。' },
        ],
      },
    ],
  },
];

export const THIRD_PARTY_PLUGIN_CATALOG: PluginDetail[] = [
  {
    id: 'dida365',
    name: '滴答清单',
    description: '任务和日程管理，适合把 AI 生成的待办落到执行系统。',
    overview: '这个插件适合把聊天里生成的任务、提醒和清单结构化写入滴答清单，用于执行闭环。',
    icon: '/icons/ticktick.svg',
    iconBg: '#4772FA',
    capabilities: ['任务创建'],
    section: 'third-party',
    enabled: false,
    vendor: 'Dida365',
    docsUrl: 'https://www.dida365.com',
    functions: [
      { name: '任务创建', description: '把待办项落到指定清单或项目。' },
      { name: '提醒设置', description: '支持截止时间、提醒时间和优先级配置。' },
    ],
    apis: [
      {
        name: 'createTask',
        type: 'tool',
        description: '创建一条新的待办任务。',
        params: [
          { name: 'title', type: 'string', required: true, description: '任务标题。' },
          { name: 'dueDate', type: 'string', required: false, description: '截止时间。' },
          { name: 'priority', type: 'number', required: false, description: '优先级。' },
        ],
      },
    ],
  },
  {
    id: 'garmin',
    name: 'Garmin',
    description: '运动与健康数据，适合做训练复盘和健康跟踪。',
    overview: '这个插件适合聚合 Garmin 的活动和健康数据，用于训练分析、恢复判断和区间复盘。',
    icon: '/icons/garmin.svg',
    iconBg: '#000000',
    capabilities: ['运动信息获取'],
    section: 'third-party',
    enabled: false,
    vendor: 'Garmin',
    docsUrl: 'https://www.garmin.com',
    functions: [
      { name: '活动读取', description: '按时间区间读取训练活动记录。' },
      { name: '健康汇总', description: '读取步数、睡眠和心率等健康指标。' },
    ],
    apis: [
      {
        name: 'getActivities',
        type: 'tool',
        description: '获取指定时间段内的活动数据。',
        params: [
          { name: 'dateFrom', type: 'string', required: true, description: '开始日期。' },
          { name: 'dateTo', type: 'string', required: true, description: '结束日期。' },
        ],
      },
      {
        name: 'getHealthMetrics',
        type: 'tool',
        description: '获取某一天的健康指标汇总。',
        params: [
          { name: 'date', type: 'string', required: true, description: '目标日期。' },
        ],
      },
    ],
  },
  {
    id: 'notion',
    name: 'Notion',
    description: '笔记和知识库，适合知识沉淀、文档同步和内容检索。',
    overview: '这个插件适合把 AI 生成的内容写回 Notion，或者从已有知识库中读取信息做进一步整理。',
    icon: '/icons/notion.svg',
    iconBg: '#000000',
    capabilities: ['笔记信息获取'],
    section: 'third-party',
    enabled: false,
    vendor: 'Notion',
    docsUrl: 'https://www.notion.so',
    functions: [
      { name: '页面读取', description: '读取指定页面或数据库中的内容。' },
      { name: '内容写入', description: '把结构化内容同步回页面或数据库。' },
    ],
    apis: [
      {
        name: 'queryPages',
        type: 'tool',
        description: '搜索或查询页面与数据库记录。',
        params: [
          { name: 'query', type: 'string', required: true, description: '搜索词或筛选条件。' },
        ],
      },
      {
        name: 'appendBlock',
        type: 'tool',
        description: '向页面追加新的内容块。',
        params: [
          { name: 'pageId', type: 'string', required: true, description: '目标页面 ID。' },
          { name: 'content', type: 'string', required: true, description: '要写入的内容。' },
        ],
      },
    ],
  },
  {
    id: 'flomo',
    name: 'Flomo',
    description: '思考碎片记录，适合快速捕获灵感和摘要沉淀。',
    overview: '这个插件适合把短想法、会议摘要和灵感条目快速落到 Flomo，用于轻量记录和后续回顾。',
    icon: '/icons/flomo.svg',
    iconBg: '#73D13D',
    capabilities: ['摘要获取'],
    section: 'third-party',
    enabled: false,
    vendor: 'Flomo',
    docsUrl: 'https://flomoapp.com',
    functions: [
      { name: '卡片创建', description: '把想法、摘要和待办快速记录成一条 memo。' },
      { name: '内容汇总', description: '按关键词查询已有 memo，用于复盘和再组织。' },
    ],
    apis: [
      {
        name: 'createMemo',
        type: 'tool',
        description: '创建一条新的 Flomo memo。',
        params: [
          { name: 'content', type: 'string', required: true, description: 'memo 内容。' },
          { name: 'tags', type: 'string[]', required: false, description: '标签列表。' },
        ],
      },
      {
        name: 'searchMemos',
        type: 'tool',
        description: '按关键词搜索已有 memo。',
        params: [
          { name: 'query', type: 'string', required: true, description: '搜索关键词。' },
        ],
      },
    ],
  },
];

export const PLUGIN_CATALOG: PluginDetail[] = [
  ...OFFICIAL_PLUGIN_CATALOG,
  ...THIRD_PARTY_PLUGIN_CATALOG,
];

export function getPluginById(pluginId: string) {
  return PLUGIN_CATALOG.find((plugin) => plugin.id === pluginId) ?? null;
}
