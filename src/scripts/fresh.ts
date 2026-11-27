// GitHub Pages lets browsers cache HTML for 10 minutes. If this page is an older
// build than the one deployed now, reload once so visitors never see a stale page.
const current = document.querySelector<HTMLMetaElement>('meta[name="build-id"]')?.content;
const versionUrl = document.querySelector<HTMLMetaElement>('meta[name="version-url"]')?.content;

if (current && versionUrl) {
  fetch(versionUrl, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((v: { build?: string } | null) => {
      if (!v?.build || v.build === current) return;
      const key = `reloaded-for-${v.build}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
      } catch {
        return;
      }
      window.location.reload();
    })
    .catch(() => {});
}
