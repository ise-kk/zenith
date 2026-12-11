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
  // v59: more Messier objects (2026-12-11; whole-object views preferred; DSS-only frames, sub-arcminute close-ups,
  // M65 (mosaic with blank corners) and M67 (DSS only) left out)
  M2: { id: 'potw1913a', src: 'esahubble', credit: 'ESA/Hubble & NASA, G. Piotto et al.', fov: [2.43, 2.44] },
  M7: { id: 'eso1406a', src: 'eso', credit: 'ESO', fov: [33.11, 32.12] },
  M11: { id: 'eso1430a', src: 'eso', credit: 'ESO', fov: [35.59, 25.7] },
  M12: { id: 'potw1113a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.26, 3.1] },
  M13: { id: 'opo0840a', src: 'esahubble', credit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)', fov: [3.53, 3.53] },
  M15: { id: 'potw1107a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.41, 3.41] },
  M17: { id: 'eso1119a', src: 'eso', credit: 'ESO/INAF-VST/OmegaCAM. Acknowledgement: OmegaCen/Astro-WISE/Kapteyn Institute', fov: [53.4, 53.4] },
  M18: { id: 'eso1628a', src: 'eso', credit: 'ESO', fov: [109.1, 71.75] },
  M22: { id: 'potw1514a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.42, 3.49] },
  M28: { id: 'potw1910a', src: 'esahubble', credit: 'ESA/Hubble & NASA, J. E. Grindlay et al.', fov: [2.71, 2.64] },
  M30: { id: 'heic0918a', src: 'esahubble', credit: 'NASA/ ESA', fov: [3.42, 3.5] },
  M33: { id: 'eso1424a', src: 'eso', credit: 'ESO', fov: [68.01, 57.04] },
  M43: { id: 'heic0601a', src: 'esahubble', credit: 'NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team', fov: [30.03, 30.03] },
  M47: { id: 'eso1441a', src: 'eso', credit: 'ESO', fov: [34.22, 33.02] },
  M49: { id: 'potw1911a', src: 'esahubble', credit: 'ESA/Hubble & NASA, J. Blakenslee, P Cote et al.', fov: [3.1, 2.57] },
  M54: { id: 'potw1145a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.56, 3.49] },
  M55: { id: 'm55-3point6-m_copy', src: 'eso', credit: 'ESO', fov: [41.98, 41.26] },
  M56: { id: 'potw1234a', src: 'esahubble', credit: 'NASA & ESA Acknowledgement: Gilles Chapdelaine', fov: [3.48, 3.56] },
  M57: { id: 'heic1310b', src: 'esahubble', credit: 'Credit for Hubble data: NASA, ESA, C. Robert O’Dell (Vanderbilt University), and David Thompson (LBTO)', fov: [4.62, 4.29] },
  M60: { id: 'heic1213a', src: 'esahubble', credit: 'NASA, ESA', fov: [6.14, 5.18] },
  M61: { id: 'potw1901a', src: 'eso', credit: 'ESO', fov: [6.11, 6.24] },
  M62: { id: 'potw1915a', src: 'esahubble', credit: 'ESA/Hubble & NASA, S. Anderson et al.', fov: [2.7, 2.77] },
  M63: { id: 'potw1536a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [1.83, 1.71] },
  M64: { id: 'opo0404a', src: 'esahubble', credit: 'NASA/ESA and The Hubble Heritage Team (AURA/STScI)', fov: [1.49, 1.77] },
  M66: { id: 'heic1006a', src: 'esahubble', credit: 'NASA, ESA and the Hubble Heritage (STScI/AURA)-ESA/Hubble Collaboration. Acknowledgement: Davide De Martin and Robert Gendler', fov: [3.26, 2.25] },
  M68: { id: 'potw1231a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.39, 3.48] },
  M69: { id: 'potw1240a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.44, 3.48] },
  M70: { id: 'potw1215a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.37, 3.43] },
  M71: { id: 'potw1018a', src: 'esahubble', credit: 'ESA/Hubble and NASA', fov: [3.36, 3.39] },
  M72: { id: 'potw1001a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [3.43, 3.43] },
  M74: { id: 'potw1335a', src: 'eso', credit: 'ESO/PESSTO/S. Smartt', fov: [3.95, 3.97] },
  M75: { id: 'potw1916a', src: 'esahubble', credit: 'ESA/Hubble & NASA, F. Ferraro et al.', fov: [1.84, 1.33] },
  M76: { id: 'heic2408a', src: 'esahubble', credit: 'NASA, ESA, STScI, A. Pagan (STScI)', fov: [5.01, 3.16] },
  M77: { id: 'eso1720a', src: 'eso', credit: 'ESO', fov: [7.21, 7.2] },
  M78: { id: 'eso1635a', src: 'eso', credit: 'ESO', fov: [72.79, 54.02] },
  M79: { id: 'potw1751a', src: 'esahubble', credit: 'NASA and ESA Acknowledgement: S. Djorgovski (Caltech) and F. Ferraro (University of Bologna)', fov: [2.51, 1.67] },
  M80: { id: 'opo9926a', src: 'esahubble', credit: 'The Hubble Heritage Team (AURA/STScI/NASA/ESA)', fov: [2.93, 3.1] },
  M84: { id: 'eso0304a', src: 'eso', credit: 'ESO', fov: [33.73, 31.2] },
  M85: { id: 'potw1905a', src: 'esahubble', credit: 'ESA/Hubble & NASA, R. O\'Connell', fov: [2.55, 2.69] },
  M86: { id: 'potw1938a', src: 'esahubble', credit: 'ESA/Hubble & NASA, P. Cote et al.', fov: [3.24, 2.89] },
  M87: { id: 'eso1907b', src: 'eso', credit: 'ESO', fov: [6.92, 7.0] },
  M88: { id: 'potm2605a', src: 'esahubble', credit: 'ESA/Hubble & NASA, D. Thilker and the MAUVE-HST Team', fov: [5.31, 2.54] },
  M89: { id: 'potw1902a', src: 'esahubble', credit: 'ESA/Hubble & NASA, S. Faber et al.', fov: [2.37, 1.78] },
  M90: { id: 'potw2442a', src: 'esahubble', credit: 'ESA/Hubble & NASA, D. Thilker, J. Lee and the PHANGS-HST Team', fov: [2.76, 2.51] },
  M92: { id: 'potw1449a', src: 'esahubble', credit: 'ESA/Hubble & NASA Acknowledgement: Gilles Chapdelaine', fov: [3.47, 3.41] },
  M94: { id: 'potw1542a', src: 'esahubble', credit: 'ESA/Hubble & NASA', fov: [1.67, 1.64] },
  M95: { id: 'potw1212a', src: 'eso', credit: 'ESO', fov: [6.8, 6.81] },
  M96: { id: 'potw1143a', src: 'eso', credit: 'ESO/Oleg Maliy', fov: [6.83, 6.83] },
  M98: { id: 'potw1636a', src: 'eso', credit: 'ESO Acknowledgements: Flickr user jbarring', fov: [7.48, 6.23] },
  M99: { id: 'potw1223a', src: 'esahubble', credit: 'ESA/Hubble & NASA. Acknowledgement: Matej Novak', fov: [2.64, 2.18] },
  M100: { id: 'eso-m100', src: 'eso', credit: 'ESO/IDA/Danish 1.5 m/R. Gendler, J.-E. Ovaldsen, C. C. Thöne and C. Féron', fov: [12.38, 12.88] },
  M105: { id: 'potw1901a', src: 'esahubble', file: 'potw1901a_h', credit: 'ESA/Hubble & NASA, C. Sarazin et al.', fov: [6.31, 6.39] },
  M106: { id: 'heic1302a', src: 'esahubble', credit: 'NASA, ESA, the Hubble Heritage Team (STScI/AURA), and R. Gendler (for the Hubble Heritage Team). Acknowledgment: J. GaBany', fov: [6.59, 5.15] },
  M107: { id: 'eso1048a', src: 'eso', credit: 'ESO/ESO Imaging Survey', fov: [31.04, 28.28] },
  M110: { id: 'potw1937a', src: 'esahubble', credit: 'ESA/Hubble & NASA, L.Ferrarese et al.', fov: [2.36, 1.77] },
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
