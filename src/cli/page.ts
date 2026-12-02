import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { buildFlow, type FlowData, FlowInputError } from "../flow/build.js";
import { parseFlowInput } from "../flow/input.js";
import { renderFlowPage } from "../flow/page.js";
import { TemplateError } from "../template/render.js";
import { UsageError } from "./args.js";

const USAGE = `使い方: npm run page -- (--input <json> | --data <json>) --out <html> [--template <name>]

流れのページ(投稿をそのまま時刻順に並べ、レーンに分けて見せるページ)を HTML に書き出す。
リレーにもデータベースにも触らない。

  --input <json>      流れの入力(nostr-flow-extract が書き出すもの。形は schemas/flow-input-v1.json、
                      見本は templates/flow/sample-input.json)。ここから行とレーンに振り分けて描く
  --data <json>       振り分け済みのデータをそのまま描く(形は templates/flow/sample.json)
  --out <html>        書き出す先
  --template <name>   使うテンプレート(既定: flow)
  --help              この説明を出す

PNG にするには: node tools/shot.mjs <html> <png> --width 375`;

function readJson(path: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    throw new UsageError(`${path} を読めない`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new UsageError(`${path} を JSON として読めない: ${(error as Error).message}`);
  }
}

function main(): number {
  const { values } = parseArgs({
    options: {
      input: { type: "string" },
      data: { type: "string" },
      out: { type: "string" },
      template: { type: "string", default: "flow" },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if ((values.input === undefined) === (values.data === undefined)) {
    throw new UsageError("--input と --data のどちらか 1 つを指定する");
  }
  if (values.out === undefined) throw new UsageError("--out で書き出す先を指定する");

  const data: FlowData =
    values.input !== undefined
      ? buildFlow(parseFlowInput(readJson(values.input)))
      : (readJson(values.data as string) as FlowData);
  const html = renderFlowPage(data, values.template);
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, html);

  const segments = Array.isArray(data.segments) ? data.segments : [];
  const together = segments.filter((segment) => segment.is_together).length;
  const kinds = (data.kinds ?? []).map((kind) => `${kind.name} ${kind.count}`).join("、");
  console.log(
    `${values.out}: 最初に見せる投稿 ${data.stats?.posts ?? 0} 件(${kinds})、レーン ${data.lanes?.length ?? 0} 本、場面 ${data.stats?.moments ?? 0} 個(うち 1 本に交わる時間 ${together} 個)`,
  );
  return 0;
}

try {
  process.exitCode = main();
} catch (error) {
  if (
    error instanceof UsageError ||
    error instanceof FlowInputError ||
    error instanceof TemplateError
  ) {
    console.error(error.message);
    process.exitCode = 2;
  } else if (error instanceof TypeError && "code" in error) {
    // parseArgs が知らないオプションなどで投げる。
    console.error(`${error.message}\n\n${USAGE}`);
    process.exitCode = 2;
  } else {
    throw error;
  }
}
