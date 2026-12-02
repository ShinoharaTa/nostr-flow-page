/**
 * 本文の中の URL の見つけ方。nostr-topic-digest の src/preprocess/links.ts から写した
 * (コアと同じ切り方にするため。直すときは両方を直す)。
 */

// URL に使える ASCII の文字だけを拾う。日本語が空白なしで続いても、そこで切れる。
export const URL_PATTERN = /https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g;

/** 文末の句読点と、対になる開きのない閉じかっこを落とす。 */
export function trimUrl(url: string): string {
  let text = url;
  for (;;) {
    const last = text.at(-1);
    if (last === undefined) return text;
    if (".,;:!?'\"".includes(last)) {
      text = text.slice(0, -1);
    } else if (last === ")" && !text.includes("(")) {
      text = text.slice(0, -1);
    } else if (last === "]" && !text.includes("[")) {
      text = text.slice(0, -1);
    } else {
      return text;
    }
  }
}
