// CBP posts northbound waits only. Searchers at San Luis ask for the line to
// leave for Mexico ("fila para salir a México"), so both San Luis pages point
// to the southbound guide: in the plan section (src/pages/CrossingDetail.jsx)
// and in the FAQ (src/lib/crossingFaq.js). Only crossings with a guide written
// for that crossing are listed, by CBP port number.
export const SOUTHBOUND_GUIDE = {
  '260801': { en: 'southbound-line-san-luis-arizona-to-mexico', es: 'fila-para-salir-a-mexico-san-luis-arizona' },
  '260802': { en: 'southbound-line-san-luis-arizona-to-mexico', es: 'fila-para-salir-a-mexico-san-luis-arizona' },
};
