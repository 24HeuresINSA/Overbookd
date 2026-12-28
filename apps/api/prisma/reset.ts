import { createInterface } from "node:readline/promises";
import { Client } from "pg";

async function isConfirmed(): Promise<boolean> {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await prompt.question(
    "All data of the database will be lost. Continue? (y/N) ",
  );
  prompt.close();
  return answer.trim().toLowerCase() === "y";
}

async function main() {
  if (!(await isConfirmed())) throw new Error("Reset cancelled");

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query(
    "DROP SCHEMA IF EXISTS prisma CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public;",
  );
  await client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
