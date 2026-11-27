/** Identifies one site build; pages and /version.json share it so stale cached pages can detect a newer deploy. */
export const BUILD_ID: string = process.env.GITHUB_SHA ?? `local-${Date.now()}`;
