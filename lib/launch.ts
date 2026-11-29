// The grand-launch announcement in the top bar. It links to the public launch page; never add the
// page's ?preview= key here, which turns on a simulated test audience meant only for the team.
// The banner stops showing after `showUntil` (IST date), or set `url` to '' to hide it now.
// Off: the launch is over (29 Nov 2026). The top bar shows "List your property" as before. To show
// a banner again, put the page's address back in `url` and set a new `showUntil`.
export const LAUNCH_BANNER = {
  url: '',
  showUntil: '2026-12-31',
};

export function launchBannerActive(now = new Date()): boolean {
  if (!LAUNCH_BANNER.url) return false;
  const today = new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10); // IST
  return today <= LAUNCH_BANNER.showUntil;
}
