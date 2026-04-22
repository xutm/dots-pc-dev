import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

async function main() {
  const rows = await sql`SELECT id, name, icon, description, detail, features, examples, author, version FROM skills ORDER BY created_at DESC LIMIT 3`;
  console.log(JSON.stringify(rows, null, 2));
}

main().catch(console.error);
