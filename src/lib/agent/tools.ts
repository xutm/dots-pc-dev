import { tool } from 'ai';
import { z } from 'zod';
import type { Sandbox } from '@vercel/sandbox';

type SandboxGetter = () => Promise<Sandbox>;

export function createTools(getSandbox: SandboxGetter) {
  // Cache: once sandbox is ready, skip re-init
  let sandboxReady = false;

  const ensureSandbox = async () => {
    const sandbox = await getSandbox();
    sandboxReady = true;
    return sandbox;
  };

  return {
    showForm: tool({
      description: '向用户展示一个交互式表单（最多4个字段），让用户通过选择和填写来提供信息。当激活的经验包包含 ui.json 交互定义时使用此工具。',
      inputSchema: z.object({
        title: z.string().describe('表单标题'),
        description: z.string().describe('表单简要说明').optional(),
        fields: z.array(z.object({
          id: z.string().describe('字段唯一标识'),
          type: z.enum(['text', 'select', 'multi-select', 'date', 'number', 'textarea']).describe('字段类型'),
          label: z.string().describe('字段标签'),
          placeholder: z.string().optional().describe('占位提示文本'),
          options: z.array(z.string()).optional().describe('选项列表，用于 select 和 multi-select 类型'),
          required: z.boolean().optional().describe('是否必填'),
          defaultValue: z.string().optional().describe('默认值'),
        })).describe('表单字段列表'),
        submitText: z.string().describe('提交按钮文案').optional(),
      }),
      execute: async (args) => {
        // Return the schema back — client will render the interactive form
        return { status: 'form_displayed', title: args.title, fieldCount: args.fields.length };
      },
    }),

    initSandbox: tool({
      description: '初始化沙盒环境。在使用 readFile/writeFile/runCommand/listFiles 之前，必须先调用此工具。只需调用一次。',
      inputSchema: z.object({}),
      execute: async () => {
        if (sandboxReady) return { status: '沙盒已就绪' };
        await ensureSandbox();
        return { status: '沙盒环境初始化完成' };
      },
    }),

    readFile: tool({
      description: '读取沙盒中的文件内容（需先调用 initSandbox）',
      inputSchema: z.object({
        path: z.string().describe('文件路径，相对于 /vercel/sandbox'),
      }),
      execute: async ({ path }) => {
        const sandbox = await ensureSandbox();
        const buf = await sandbox.readFileToBuffer({ path });
        if (!buf) return { error: `文件不存在: ${path}` };
        return { path, content: buf.toString('utf-8') };
      },
    }),

    writeFile: tool({
      description: '在沙盒中创建或覆盖文件（需先调用 initSandbox）',
      inputSchema: z.object({
        path: z.string().describe('文件路径'),
        content: z.string().describe('文件内容'),
      }),
      execute: async ({ path, content }) => {
        const sandbox = await ensureSandbox();
        await sandbox.writeFiles([{ path, content: Buffer.from(content) }]);
        return { success: true, path };
      },
    }),

    runCommand: tool({
      description: '在沙盒中执行 shell 命令（需先调用 initSandbox）',
      inputSchema: z.object({
        command: z.string().describe('要执行的完整命令，例如 "npm install express"'),
      }),
      execute: async ({ command }) => {
        const sandbox = await ensureSandbox();

        try {
          // Use sh -c to support shell features (glob, pipes, redirects)
          const result = await sandbox.runCommand('sh', ['-c', command]);
          const stdout = await result.stdout();
          const stderr = await result.stderr();
          return {
            exitCode: result.exitCode,
            stdout: stdout.slice(0, 5000),
            stderr: stderr.slice(0, 2000),
          };
        } catch (err) {
          return { error: String(err) };
        }
      },
    }),

    listFiles: tool({
      description: '列出沙盒中指定目录的文件（需先调用 initSandbox）',
      inputSchema: z.object({
        path: z.string().describe('目录路径').default('.'),
      }),
      execute: async ({ path }) => {
        const sandbox = await ensureSandbox();
        try {
          const result = await sandbox.runCommand('ls', ['-la', path]);
          const stdout = await result.stdout();
          return { path, output: stdout };
        } catch (err) {
          return { error: String(err) };
        }
      },
    }),
  };
}
