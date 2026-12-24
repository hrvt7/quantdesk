/** The two live pages are isolated from other sites' windows: only then may the voice use several processor threads. Prices from the exchanges still arrive (credentialless). */
const alone = [{ key: "Cross-Origin-Opener-Policy", value: "same-origin" }, { key: "Cross-Origin-Embedder-Policy", value: "credentialless" }];
/** @type {import('next').NextConfig} */
export default { reactStrictMode: true, async headers() { return [...["/elo", "/ai", "/voice.js"].map((source) => ({ source, headers: alone })), { source: "/voice/:f*.ogg", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }]; } };
