import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildFlow, type FlowInput, FlowInputError } from "../flow/build.js";
import { parseFlowInput } from "../flow/input.js";

const sample = JSON.parse(
  readFileSync(new URL("../../templates/flow/sample-input.json", import.meta.url), "utf8"),
) as Record<string, unknown>;

describe("parseFlowInput", () => {
  it("見本の入力は schemas/flow-input-v1.json に合う", () => {
    expect(() => buildFlow(parseFlowInput(sample))).not.toThrow();
  });

  it("version がないもの、知らない版、知らない項目は読まない", () => {
    const { version: _, ...withoutVersion } = sample;
    expect(() => parseFlowInput(withoutVersion)).toThrow(/version/);
    expect(() => parseFlowInput({ ...sample, version: 2 })).toThrow(
      new FlowInputError("version 2 の入力は読めない(読めるのは版 1)"),
    );
    expect(() => parseFlowInput({ ...sample, extra: true })).toThrow(FlowInputError);
  });

  it("投稿の形が違えば、どこが違うかを出す", () => {
    const posts = [{ at: "12:00", lane: "talk", content: "" }];
    expect(() => parseFlowInput({ ...sample, posts })).toThrow(/\/posts\/0\/at/);
  });
});

describe("buildFlow の版の確かめ", () => {
  it("version を書くなら 1 だけ", () => {
    const input = { ...parseFlowInput(sample), version: 2 } as unknown as FlowInput;
    expect(() => buildFlow(input)).toThrow(FlowInputError);
  });
});
