// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Keeps schema.sql in step with the code. Text comparison only: no database
 * is contacted.
 */

const ROOT = resolve(__dirname, "..");
const readText = (path: string) =>
  readFileSync(join(ROOT, path), "utf8").replace(/\r\n/g, "\n");
const stripSqlComments = (sql: string) => sql.replace(/--.*$/gm, "");

const schema = stripSqlComments(readText("supabase/schema.sql"));

const source = ["app", "components", "lib"]
  .flatMap((dir) =>
    (readdirSync(join(ROOT, dir), { recursive: true }) as string[])
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .map((file) => readText(join(dir, file))),
  )
  .join("\n");

const unique = (values: string[]) => [...new Set(values)].sort();
const captures = (text: string, pattern: RegExp) =>
  unique([...text.matchAll(pattern)].map((m) => m[1]));
const count = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].length;

const createdTables = captures(
  schema,
  /create table (?:if not exists )?public\.(\w+)/g,
);

const createdFunctions = new Map(
  [...schema.matchAll(/create or replace function public\.(\w+)\(([^)]*)\)/g)].map(
    ([, name, args]) => [
      name,
      args
        .split(",")
        .map((arg) => arg.trim().split(/\s+/)[0])
        .filter(Boolean)
        .sort(),
    ],
  ),
);

const FROM_CALL = /\.from\(\s*["'`](\w+)["'`]\s*\)/g;
const RPC_CALL = /\.rpc\(\s*["'`](\w+)["'`]\s*,\s*\{([^}]*)\}/g;

const rpcCalls = [...source.matchAll(RPC_CALL)].map(([, name, body]) => ({
  name,
  args: captures(body, /(\w+)\s*:/g),
}));

describe("schema.sql", () => {
  it("creates every table the code reads or writes", () => {
    const tables = unique([
      ...captures(source, FROM_CALL),
      // Embedded tables in a select, such as "players:pp_players(id)"
      ...captures(source, /\w+:(pp_\w+)\(/g),
    ]);
    expect(tables.length).toBeGreaterThan(0);
    expect(createdTables).toEqual(expect.arrayContaining(tables));
  });

  it("publishes every table the code subscribes to", () => {
    const subscribed = captures(source, /\btable:\s*["'`](\w+)["'`]/g);
    const published = captures(
      schema,
      /alter publication supabase_realtime add table public\.(\w+)/g,
    );
    expect(subscribed.length).toBeGreaterThan(0);
    expect(published).toEqual(expect.arrayContaining(subscribed));
  });

  it("creates every function the code calls, with the same argument names", () => {
    expect(rpcCalls.length).toBeGreaterThan(0);
    for (const { name, args } of rpcCalls) {
      expect(createdFunctions.get(name), name).toEqual(args);
      expect(schema, `${name} is granted to anon`).toMatch(
        new RegExp(`grant execute on function public\\.${name}\\([^)]*\\)\\s+to anon`),
      );
    }
  });

  it("can read every .from() and .rpc() call in the code", () => {
    // A name held in a variable would slip past the checks above.
    expect(count(source, FROM_CALL)).toBe(
      count(source, /(?<!\b(?:Array|Buffer))\.from\(/g),
    );
    expect(rpcCalls.length).toBe(count(source, /\.rpc\(/g));
  });

  it("has the same reveal and reset functions as the 2026-07-01 file", () => {
    const migration = stripSqlComments(
      readText("supabase/2026-07-01_allow_all_players_reveal_reset.sql"),
    );
    const functions = migration.match(
      /create or replace function[\s\S]*?\n\$\$;/g,
    );
    expect(functions).toHaveLength(2);
    for (const definition of functions ?? []) {
      expect(schema).toContain(definition);
    }
  });
});
