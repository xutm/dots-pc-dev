import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { skills, installedSkills } from '../src/lib/db/schema';

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

const ALL_SKILLS = [
  {
    id: 'schengen-itinerary',
    name: '申根签行程单生成',
    icon: '✈️',
    description: '根据旅行计划自动生成符合签证要求的行程单',
    detail: '根据你的旅行目的地、天数和预算，自动生成符合申根签证要求的完整行程单，包含每日安排、酒店、交通方式等。',
    examples: JSON.stringify([{
      input: '帮我生成一份申根签证的行程单，我计划去法国和意大利旅行 10 天，预算 2 万元',
      output: '已为您生成 10 天法意行程单：\n\nDay 1-4 巴黎：卢浮宫、埃菲尔铁塔、凡尔赛宫\n住宿：Hotel Le Marais, 12 Rue de Rivoli\n\nDay 5 巴黎→罗马：TGV 转航班\n\nDay 5-8 罗马：斗兽场、梵蒂冈、许愿池\n住宿：Hotel Roma Centro, Via Nazionale 15\n\nDay 9-10 佛罗伦萨：乌菲兹美术馆、圣母百花大教堂',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.2.0',
  },
  {
    id: 'rental-contract-check',
    name: '租房合同检查',
    icon: '🏠',
    description: '检查租房合同中的风险条款和注意事项',
    detail: '上传或粘贴租房合同内容，自动识别其中的风险条款、不合理规定，并给出修改建议，保护租户权益。',

    examples: JSON.stringify([{
      input: '合同里写了"提前退租需支付 3 个月租金作为违约金"，这合理吗？',
      output: '⚠️ 风险等级：高\n\n该条款违约金过高，不合理。根据《民法典》第五百八十五条，违约金应与实际损失相当。\n\n建议修改为："提前退租需提前 30 天书面通知，违约金不超过 1 个月租金。"',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.1.0',
  },
  {
    id: 'gift-recommendation',
    name: '礼物推荐',
    icon: '🎁',
    description: '根据场景和预算推荐合适的礼物',
    detail: '根据送礼对象、场景、预算等信息，推荐个性化的礼物方案，附带购买建议和创意包装方式。',
    examples: JSON.stringify([{
      input: '女朋友生日快到了，预算 500 元左右，她喜欢摄影和旅行',
      output: '为您推荐 3 个礼物方案：\n\n1. 🎒 Peak Design 便携相机包（¥459）\n2. 📸 拍立得 mini 12 + 相纸套装（¥499）\n3. 🗺️ 定制旅行刮刮地图 + 旅行日记本（¥280）',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.0.0',
  },
  {
    id: 'meal-planner',
    name: '每周菜单规划',
    icon: '🥗',
    description: '根据饮食偏好和营养需求，生成一周菜单',
    detail: '智能规划一周三餐，营养均衡，并生成对应的购物清单，帮你省去每天想吃什么的烦恼。',
    examples: JSON.stringify([{
      input: '帮我规划下周菜单，两个人吃，不吃辣，预算 500 元',
      output: '周一：\n早餐：牛奶燕麦粥 + 水煮蛋\n午餐：番茄牛腩面\n晚餐：清蒸鲈鱼 + 蒜蓉西兰花 + 米饭\n\n📋 购物清单（预估 ¥480）：\n肉类：牛腩500g、鸡胸肉400g...',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.0.0',
  },
  {
    id: 'resume-polish',
    name: '简历优化',
    icon: '📄',
    description: '分析并优化简历内容，提升求职竞争力',
    detail: '分析简历结构和内容，针对目标职位优化关键词、量化成果表达，提升通过率。',
    examples: JSON.stringify([{
      input: '我的工作经历写的是"负责公司产品设计工作"，目标是大厂产品经理',
      output: '优化建议：\n\n❌ 原文："负责公司产品设计工作"\n✅ 改为："主导 B 端 SaaS 产品从 0 到 1 设计，覆盖 3 条业务线，上线后用户活跃度提升 40%"',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.0.0',
  },
  {
    id: 'travel-budget',
    name: '旅行预算规划',
    icon: '💰',
    description: '根据目的地和天数生成详细预算方案',
    detail: '根据目的地、天数、人数和旅行风格，生成分项预算方案，帮你合理控制旅行开销。',
    examples: JSON.stringify([{
      input: '两个人去日本玩 7 天，中等预算',
      output: '🇯🇵 日本 7 天双人预算（中等）：\n\n✈️ 机票：¥6,000\n🏨 住宿：¥7,000\n🚄 交通：¥2,400\n🍱 餐饮：¥4,200\n\n合计：约 ¥24,200',
    }]),
    author: '社区',
    isOfficial: false,
    version: '0.9.0',
  },
  {
    id: 'email-writer',
    name: '邮件撰写助手',
    icon: '✉️',
    description: '快速生成专业得体的中英文邮件',
    detail: '根据场景和要点，快速生成专业、得体的邮件内容，支持中英文切换。',
    examples: JSON.stringify([{
      input: '帮我写一封英文邮件，催促客户回复上周发的合同',
      output: 'Subject: Follow-up: Contract Review\n\nDear [Client Name],\n\nI hope this email finds you well. I\'m writing to follow up on the contract we sent over last week...',
    }]),
    author: '社区',
    isOfficial: false,
    version: '1.1.0',
  },
  {
    id: 'pet-care',
    name: '宠物护理指南',
    icon: '🐱',
    description: '提供科学的宠物饲养和健康管理建议',
    detail: '为猫狗等宠物提供科学的饲养建议、健康管理方案和异常症状判断参考。',
    examples: JSON.stringify([{
      input: '我家猫最近总是打喷嚏，需要去医院吗？',
      output: '🐱 猫咪打喷嚏分析：\n\n可能原因：\n1. 灰尘/气味刺激（最常见）\n2. 上呼吸道感染\n3. 过敏反应\n\n⚠️ 需就医：持续超 3 天、黄绿鼻涕、食欲下降',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.0.0',
  },
  {
    id: 'home-repair',
    name: '家庭维修指南',
    icon: '🔧',
    description: '常见家庭维修问题的解决方案和教程',
    detail: '提供水电、家具、家电等常见家庭维修问题的排查步骤和解决方案。',
    examples: JSON.stringify([{
      input: '马桶一直流水不停怎么修？',
      output: '🔧 马桶漏水排查：\n\n1. 检查浮球位置 → 调低浮球臂\n2. 检查排水阀橡胶垫 → 更换密封垫（¥5-15）\n3. 检查进水阀 → 更换进水阀（¥20-40）\n\n⏱️ 预计 15-30 分钟，成本 ¥5-40',
    }]),
    author: '社区',
    isOfficial: false,
    version: '0.8.0',
  },
  {
    id: 'interview-prep',
    name: '面试准备',
    icon: '💼',
    description: '模拟面试问答，提供针对性改进建议',
    detail: '针对目标职位模拟面试，分析你的回答并给出改进建议。',
    examples: JSON.stringify([{
      input: '面试官问"你最大的缺点是什么"，我该怎么回答？',
      output: '💡 策略：选真实但不致命的缺点，重点放在改进行动。\n\n✅ 示例：\n"我之前过于追求完美导致交付偏慢。现在用 MVP 思维，先交付核心功能再迭代，最近两个项目都提前完成了。"',
    }]),
    author: '官方',
    isOfficial: true,
    version: '1.0.0',
  },
  {
    id: 'fitness-plan',
    name: '健身计划',
    icon: '🏃',
    description: '定制个人健身方案和运动计划',
    detail: '根据身体状况、目标和可用时间，定制个性化的健身方案。',
    examples: JSON.stringify([{
      input: '我想减脂，每周能锻炼 3 次，每次 1 小时，没有器械',
      output: '🏃 居家减脂计划（每周 3 次）：\n\n周一 全身燃脂 HIIT\n- 开合跳 30s × 4 组\n- 波比跳 10 个 × 3 组\n\n周三 上肢+核心\n- 俯卧撑 12 个 × 4 组\n- 平板支撑 45s × 3 组\n\n🍽️ 每日热量控制 1800kcal',
    }]),
    author: '社区',
    isOfficial: false,
    version: '0.9.0',
  },
];

// Skills to pre-install
const PRE_INSTALLED = ['schengen-itinerary', 'rental-contract-check', 'gift-recommendation'];

async function seed() {
  console.log('Seeding skills...');

  // Upsert all skills
  for (const skill of ALL_SKILLS) {
    await db.insert(skills).values(skill).onConflictDoUpdate({
      target: skills.id,
      set: {
        name: skill.name,
        icon: skill.icon,
        description: skill.description,
        detail: skill.detail,
        examples: skill.examples,
        author: skill.author,
        isOfficial: skill.isOfficial,
        version: skill.version,
      },
    });
    console.log(`  ✓ ${skill.name}`);
  }

  // Pre-install some skills
  for (const skillId of PRE_INSTALLED) {
    await db.insert(installedSkills).values({ skillId }).onConflictDoNothing();
  }
  console.log(`  ✓ Pre-installed ${PRE_INSTALLED.length} skills`);

  console.log('Done!');
}

seed().catch(console.error);
