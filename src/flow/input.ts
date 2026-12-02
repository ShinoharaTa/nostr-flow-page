/**
 * ファイルで受け取った流れの入力を、schemas/flow-input-v1.json で確かめる。
 * 流れの入力は nostr-flow-extract が書き出す。形を変えるときは版を上げ、両方のリポジトリの schemas を直す。
 */
import { readFileSync } from "node:fs";
import { Ajv } from "ajv";
import { type FlowInput, FlowInputError } from "./build.js";

export const FLOW_INPUT_VERSION = 1;

const schema = JSON.parse(
  readFileSync(new URL("../../schemas/flow-input-v1.json", import.meta.url), "utf8"),
);
const validate = new Ajv({ allErrors: true }).compile(schema);

/** 形が合っていれば FlowInput として返す。合わなければ、どこが違うかを並べて FlowInputError を投げる。 */
export function parseFlowInput(value: unknown): FlowInput {
  if (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    value.version !== FLOW_INPUT_VERSION
  ) {
    throw new FlowInputError(
      `version ${String(value.version)} の入力は読めない(読めるのは版 ${FLOW_INPUT_VERSION})`,
    );
  }
  if (!validate(value)) {
    const problems = (validate.errors ?? [])
      .slice(0, 5)
      .map((error) => `  ${error.instancePath || "(全体)"}: ${error.message ?? ""}`)
      .join("\n");
    throw new FlowInputError(
      `流れの入力の形が schemas/flow-input-v1.json と合わない:\n${problems}`,
    );
  }
  return value as FlowInput;
}
