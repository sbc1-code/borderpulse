// Pause Adsterra sitewide after reports of visitors being sent away from the site.
export const ADSTERRA_ENABLED = false;

// The second ad position: the end of the page, below everything a reader came for.
//
// Adsterra allows one Native Banner placement per website, and borderpulse.com's
// one (29055831) already fills the spot after the answer. So this position takes
// an Adsterra "Banner" placement instead: a fixed-size unit served in an iframe.
// 300x250 fits a 320px phone and sits centered on desktop.
//
// Paste the placement from Adsterra's Get code dialog: the key from atOptions and
// the invoke.js URL. Leave it null to keep the position empty; nothing is
// requested for it then.
//
//   export const BOTTOM_AD = {
//     containerId: 'bp-bottom-ad',
//     scriptSrc: 'https://www.highperformanceformat.com/<key>/invoke.js',
//     banner: { key: '<key>', width: 300, height: 250 },
//   };
export const BOTTOM_AD = null;
