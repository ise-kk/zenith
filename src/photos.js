// v57: photographs for object cards. Each was checked on its official page (2026-12-11): ESA/Hubble
// (esahubble.org) and ESO (eso.org) release images under CC BY 4.0 — commercial use allowed, the credit must be
// shown in full, unaltered, next to the image (not hidden or separated), with an active link; no implied
// endorsement; logos not covered. Only resized here (no other change). Files: photos/<id>.jpg, loaded on demand.
// Colours in all of them are stretched and partly assigned to filters (some include infrared or one gas's light), so
// the card always says the colours and brightness are not what an eye at a telescope sees. `fov`: the original's field (′).
// Not included: M101 (heic0602a — a seven-part credit that will not fit legibly on a phone card),
// Mars (heic1814c — taken during the 2018 global dust storm, not its usual look).
export const PHOTOS = {
  M1: { id: 'heic0515a', src: 'esahubble', credit: 'NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)', fov: [6.41, 6.41] },
  M8: { id: 'eso0936a', src: 'eso', credit: 'ESO', fov: [93.49, 62.61] },
  M16: { id: 'eso0926a', src: 'eso', credit: 'ESO', fov: [32.08, 32.08] },
  M17: { id: 'eso0925a', src: 'eso', credit: 'ESO', fov: [8.57, 8.57] },
  M20: { id: 'eso0930a', src: 'eso', credit: 'ESO', fov: [13.89, 22.82] },
  M27: { id: 'eso9846a', src: 'eso', credit: 'ESO/I. Appenzeller, W. Seifert, O. Stahl, M. Zamani', fov: [6.76, 6.82] },
  M31: { id: 'heic2501a', src: 'esahubble', credit: 'NASA, ESA, B. Williams (University of Washington)', fov: [140.6, 32.88] },
  M42: { id: 'heic0601a', src: 'esahubble', credit: 'NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team', fov: [30.03, 30.03] },
  M45: { id: 'opo0420a', src: 'esahubble', credit: 'NASA, ESA and AURA/Caltech', fov: null },
  M51: { id: 'heic0506a', src: 'esahubble', credit: 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)', fov: [9.56, 6.64] },
  M81: { id: 'heic0710a', src: 'esahubble', credit: 'NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: A. Zezas and J. Huchra (Harvard-Smithsonian Center for Astrophysics)', fov: [18.85, 12.67] },
  M82: { id: 'heic0604a', src: 'esahubble', credit: 'NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: J. Gallagher (University of Wisconsin), M. Mountain (STScI) and P. Puxley (NSF).', fov: [7.91, 6.17] },
  M83: { id: 'eso0825a', src: 'eso', credit: 'ESO', fov: [17.59, 17.59] },
  M104: { id: 'heic2506a', src: 'esahubble', credit: 'ESA/Hubble & NASA, K. Noll', fov: [9.54, 5.65] },
  Jupiter: { id: 'heic1914a', src: 'esahubble', credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley)', fov: null, planet: true },
  Saturn: { id: 'heic1917a', src: 'esahubble', credit: 'NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley)', fov: null, planet: true },
};
export function photoFor(o) {
  if (!o) return null;
  const p = o.kind === 'messier' && o.m ? PHOTOS[o.m[0]] : o.kind === 'planet' ? PHOTOS[o.en] : null;
  return p && !p.todo ? p : null; // todo: licence checked, image not fetched yet
}
export const photoPage = (p) => p.src === 'eso' ? `https://www.eso.org/public/images/${p.id}/` : `https://esahubble.org/images/${p.id}/`;
export const photoBy = (p) => p.src === 'eso' ? 'ESO' : 'ESA/Hubble';
