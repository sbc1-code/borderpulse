// The second ad position: the end of the page, below everything a reader came for.
//
// It is wired and empty. The one Adsterra placement can render once per page, so
// this position needs a placement of its own: a second Native Banner placement
// from the same Adsterra account, pasted here as its container id and script URL.
// Leave it null to keep the position empty; nothing is requested for it then.
//
//   export const BOTTOM_AD = {
//     containerId: 'container-...',
//     scriptSrc: 'https://.../invoke.js',
//   };
export const BOTTOM_AD = null;
