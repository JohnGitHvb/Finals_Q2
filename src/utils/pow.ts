// Challenge B Extra Credit: Proof of Work
// Mines a nonce such that SHA-256("{title}|{nonce}") hex starts with "00".
// Uses the Web Crypto API (available in all modern browsers and Vite's dev server).

async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function mineNonce(title: string): Promise<number> {
  console.group(`%c⛏ PoW Mining — "${title}"`, "color: #f59e0b; font-weight: bold");
  console.time("mining duration");
  let nonce = 0;
  while (true) {
    const hex = await sha256Hex(`${title}|${nonce}`);
    if (hex.startsWith("00")) {
      console.timeEnd("mining duration");
      console.log(`%c✔ Valid nonce found`, "color: #22c55e; font-weight: bold");
      console.log(`  Input  : "${title}|${nonce}"`);
      console.log(`  SHA-256: ${hex}`);
      console.log(`  Nonce  : ${nonce}`);
      console.groupEnd();
      return nonce;
    }
    nonce++;
  }
}
