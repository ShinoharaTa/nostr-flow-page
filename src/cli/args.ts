/** オプションの書き方の誤り。文言だけを出して終了コード 2 で終わる。 */
export class UsageError extends Error {}

export function integerAtLeast(min: number, name: string, value: string): number {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min) {
    throw new UsageError(`--${name} は ${min} 以上の整数にする(${value} は使えない)`);
  }
  return number;
}
