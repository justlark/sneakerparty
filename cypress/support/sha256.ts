// SHA-256 hex digest, computed with the browser's Web Crypto API. Specs run in
// the browser, where Node's "crypto" module isn't available (Cypress stopped
// bundling a polyfill for it in version 15).
export const sha256Hex = (win: Cypress.AUTWindow, input: string) =>
  win.crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(input))
    .then((buffer) =>
      Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join(""),
    );
