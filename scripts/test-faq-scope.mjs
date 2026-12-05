import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertNoGlobalFaq, checkBuiltCrossingFaqs, checkHtmlFaqScope, parseJsonLd } from './check-faq-scope.mjs';
import { crossingFaq, crossingFaqJsonLd, faqText } from '../src/lib/crossingFaq.js';

const script = (value) => `<script type="application/ld+json">${JSON.stringify(value).replace(/<\/script/gi, '<\\/script')}</script>`;

test('parses every JSON-LD block with arrays, graphs, and safe script escaping', () => {
  const graph = { '@graph': [{ '@type': 'WebSite', name: 'Border Pulse' }] };
  const array = [{ '@type': 'Place', name: '</script><script>example</script>' }];
  const html = `${script(graph)}<script>not JSON</script>${script(array).replace('type="application/ld+json"', "id='route' type='application/ld+json'")}`;
  assert.deepEqual(parseJsonLd(html, 'fixture'), [graph, array]);
});

test('fails on a malformed later JSON-LD block rather than reading only the first', () => {
  assert.throws(() => parseJsonLd(`${script({ '@type': 'WebSite' })}<script type="application/ld+json">{bad}</script>`, 'fixture'), /fixture: invalid JSON-LD block 2/);
});

test('rejects each removed homepage question, including escaped JSON text', () => {
  const questions = [
    'Where do northbound wait times come from?',
    'How are southbound delays estimated?',
    'What does no current wait time mean?',
    'What runs in my browser?',
  ];
  for (const name of questions) {
    const faq = { '@graph': [{ '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name }] }] };
    // Escape inside the JSON body, leaving the script tag intact.
    const escaped = script(faq).replace(name, name.replaceAll(' ', '\\u0020'));
    assert.throws(() => assertNoGlobalFaq(parseJsonLd(escaped, 'fixture'), 'fixture'), /removed global question/);
  }
});

test('rejects the active-southbound claim even without the original questions', () => {
  const schema = { '@type': 'FAQPage', mainEntity: [{ acceptedAnswer: {
    text: 'CBP does not publish southbound wait times. Border Pulse estimates delay at major crossings using live routing conditions and crossing-specific baseline travel times.',
  } }] };
  assert.throws(() => assertNoGlobalFaq([schema], 'fixture'), /active southbound routing claim/);
});

test('allows a crossing-specific FAQ and leaves visible homepage answers outside schema checks', () => {
  const crossingFaq = { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'What hours is San Ysidro open?' }] };
  const html = '<details>Where do northbound wait times come from? Southbound estimates are paused.</details>' + script(crossingFaq);
  assert.doesNotThrow(() => checkHtmlFaqScope(html, 'fixture'));
});


test('rejects the stale active-southbound claim outside JSON-LD too', () => {
  const html = '<p>Border Pulse estimates delay at major crossings using live routing conditions and crossing-specific baseline travel times.</p>';
  assert.throws(() => checkHtmlFaqScope(html, 'fixture'), /active southbound routing claim/);
});

// Crossing page FAQ: one source (src/lib/crossingFaq.js) for the visible list
// and the FAQPage structured data. Direct answers first, dated, from the data
// the page already has.
const otay = {
  port_number: '250601', name: 'Otay Mesa', state: 'CA', hours: '24 hrs/day', port_status: 'Open',
  lanes: {
    passenger_standard: { status: 'delay', delay_minutes: 90, lanes_open: 2, update_time: 'At 2:00 pm PST' },
    passenger_sentri: { status: 'delay', delay_minutes: 30, lanes_open: 1, update_time: 'At 2:00 pm PST' },
  },
};
const deconcini = {
  port_number: '260401', name: 'Nogales - Deconcini', state: 'AZ', hours: '24 hrs/day', port_status: 'Open',
  lanes: { passenger_standard: { status: 'delay', delay_minutes: 75, lanes_open: 3, update_time: 'At 1:00 pm MST' } },
};
const losIndios = {
  port_number: '535503', name: 'Brownsville - Los Indios', state: 'TX', hours: '6 am-10 pm', port_status: 'Open',
  lanes: { passenger_standard: { status: 'Update Pending', delay_minutes: null, lanes_open: null, update_time: null } },
};
const fetchedAt = '2026-12-04T23:25:14.760Z';
const aggregate = { overall_best_hour: 1, overall_best_median: 25 };
const faq = (crossing, slug, lang, extra = {}) => crossingFaq(crossing, { lang, slug, aggregate, fetchedAt, ...extra });
const answer = (items, start) => faqText(items.find((item) => item.q.startsWith(start)).a);

test('current wait answers with the CBP number, report clock, lanes and the check time', () => {
  assert.equal(answer(faq(otay, 'otay-mesa', 'en'), 'What are the current'),
    'At 2:00 pm PST, CBP reported 90 minutes for standard passenger cars at Otay Mesa, with 2 lanes open. Border Pulse checked CBP on Friday, December 4, 2026 at 3:25 PM PST. Waits change through the day, so check the latest report before you leave.');
  assert.equal(answer(faq(otay, 'otay-mesa', 'es'), '¿Cuáles son'),
    'A las 2:00 p. m. PST, CBP reportó 90 minutos para autos estándar en Otay Mesa, con 2 carriles abiertos. Border Pulse consultó a CBP el viernes, 4 de diciembre de 2026, 3:25 p.m. PST. La espera cambia durante el día; revisa el reporte más reciente antes de salir.');
  assert.match(answer(faq(deconcini, 'nogales-deconcini', 'es'), '¿Cuáles son'), /^A la 1:00 p\. m\. MST, CBP reportó 75 minutos/);
  const oneLane = { ...otay, lanes: { passenger_standard: { status: 'no delay', delay_minutes: 1, lanes_open: 1, update_time: 'At 2:00 pm PST' } } };
  assert.match(answer(faq(oneLane, 'otay-mesa', 'en'), 'What are the current'), /reported 1 minute for standard passenger cars at Otay Mesa, with 1 lane open\./);
  const noLanes = { ...otay, lanes: { passenger_standard: { status: 'no delay', delay_minutes: 0, lanes_open: null, update_time: 'At 2:00 pm PST' } } };
  assert.match(answer(faq(noLanes, 'otay-mesa', 'en', { fetchedAt: null }), 'What are the current'), /^At 2:00 pm PST, CBP reported 0 minutes for standard passenger cars at Otay Mesa\. Waits change/);
});

test('current wait falls back to the generic answer when CBP has no standard-lane number', () => {
  const generic = {
    en: 'Border Pulse pulls the latest wait time for Brownsville - Los Indios from U.S. Customs and Border Protection on a regular schedule.',
    es: 'Border Pulse toma el tiempo de espera más reciente de Brownsville - Los Indios de U.S. Customs and Border Protection (CBP) con regularidad.',
  };
  for (const lang of ['en', 'es']) {
    assert.equal(answer(faq(losIndios, 'brownsville-los-indios', lang), lang === 'es' ? '¿Cuáles son' : 'What are the current'), generic[lang]);
    for (const lanes of [{}, { passenger_standard: { status: 'Lanes Closed', delay_minutes: null } }]) {
      assert.equal(answer(faq({ ...losIndios, lanes }, 'brownsville-los-indios', lang), lang === 'es' ? '¿Cuáles son' : 'What are the current'), generic[lang]);
    }
    // A closed port never shows a retained number.
    assert.doesNotMatch(answer(faq({ ...otay, port_status: 'Closed' }, 'otay-mesa', lang), lang === 'es' ? '¿Cuáles son' : 'What are the current'), /90/);
  }
});

test('hours lead with a yes for 24-hour crossings and give posted hours otherwise', () => {
  const en = faq(otay, 'otay-mesa', 'en');
  assert.equal(answer(en, 'Is Otay Mesa open 24 hours?'), 'Yes. Otay Mesa is open 24 hours a day, per CBP. Hours can change on U.S. federal holidays.');
  assert.equal(answer(faq(otay, 'otay-mesa', 'es'), '¿Otay Mesa abre las 24 horas?'), 'Sí. Otay Mesa abre las 24 horas del día, según CBP. El horario puede cambiar en días festivos federales de EE.UU.');
  assert.equal(answer(faq(losIndios, 'brownsville-los-indios', 'en'), 'What hours is Brownsville - Los Indios open?'),
    'Brownsville - Los Indios is open 6 am-10 pm, per the hours CBP posts. It is not open 24 hours. Hours can change on U.S. federal holidays.');
  assert.equal(answer(faq(losIndios, 'brownsville-los-indios', 'es'), '¿Cuál es el horario de Brownsville - Los Indios?'),
    'Horario publicado por CBP para Brownsville - Los Indios: 6 a. m. a 10 p. m. No abre las 24 horas. El horario puede cambiar en días festivos federales de EE.UU.');
  assert.equal(answer(faq({ ...losIndios, hours: '' }, 'brownsville-los-indios', 'en'), 'What hours'), 'Check the official CBP hours for Brownsville - Los Indios. Hours can change on U.S. federal holidays.');
});

test('camera question only where a camera source exists, naming who publishes it', () => {
  assert.equal(answer(faq(otay, 'otay-mesa', 'en'), 'Is there a live camera at Otay Mesa?'),
    'Caltrans publishes a camera on the U.S. road approach to Otay Mesa, shown in the cameras section of this page. It shows U.S. roads, not the inspection line from Mexico into the U.S.');
  assert.match(answer(faq(deconcini, 'nogales-deconcini', 'en'), 'Is there a live camera'), /^The Gobierno Municipal de Nogales publishes camera views for Nogales - Deconcini on its own site/);
  assert.match(answer(faq({ ...otay, port_number: '240202', name: 'El Paso - Paso Del Norte (PDN)' }, 'el-paso-paso-del-norte-pdn', 'es'), '¿Hay cámara'), /^Sí\. El Fideicomiso de Puentes Fronterizos de Chihuahua publica cámaras en vivo/);
  assert.match(answer(faq({ ...otay, port_number: '230401', name: 'Laredo - Bridge I' }, 'laredo-bridge-i', 'en'), 'Is there a live camera'), /still images .* They are not live video\.$/);
  const link = faq(otay, 'otay-mesa', 'en').find((item) => item.q.startsWith('Is there a live camera')).a.find((part) => typeof part === 'object');
  assert.deepEqual(link, { text: 'cameras section', href: '#cameras' });
  for (const lang of ['en', 'es']) {
    assert.ok(!faq(losIndios, 'brownsville-los-indios', lang).some((item) => /camera|cámara/i.test(item.q)));
  }
});

test('same-city question names every local crossing neutrally, links them and the city report', () => {
  const en = faq(deconcini, 'nogales-deconcini', 'en').find((item) => item.q === 'Which Nogales crossing should I use?');
  assert.equal(faqText(en.a), 'Border Pulse reports 3 crossings into the U.S. from Nogales: DeConcini, Mariposa and Morley Gate. Each has its own lanes, posted hours and wait, so compare the latest CBP report for each one on the Nogales report.');
  assert.deepEqual(en.a.filter((part) => typeof part === 'object').map((part) => part.href), ['/crossing/nogales-mariposa/', '/crossing/nogales-morley-gate/', '/city/nogales/']);
  const es = faq(deconcini, 'nogales-deconcini', 'es').find((item) => item.q === '¿Qué garita de Nogales me conviene?');
  // Spanish answers use the Spanish city report's names; Mariposa and Morley Gate have none.
  assert.equal(faqText(es.a), 'Border Pulse reporta 3 garitas de Nogales hacia EE.UU.: Dennis DeConcini, Mariposa y Morley Gate. Cada cruce tiene sus propios carriles, horario publicado y tiempo de espera; compara el reporte más reciente de CBP de cada uno en el reporte de Nogales.');
  assert.deepEqual(es.a.filter((part) => typeof part === 'object').map((part) => part.href), ['/cruce/nogales-mariposa/', '/cruce/nogales-morley-gate/', '/ciudad/nogales/']);
  // Never ranks crossings: no "faster", "fastest", "best", "más rápida".
  for (const item of [en, es]) assert.doesNotMatch(faqText(item.a), /fast|best|quick|rápid|mejor/i);
  // Crossings without a page are left out; one crossing alone gets no question.
  const pages = new Set(['nogales-deconcini', 'nogales-mariposa']);
  assert.match(faqText(faq(deconcini, 'nogales-deconcini', 'en', { pages }).find((item) => item.q.startsWith('Which')).a), /2 crossings into the U\.S\. from Nogales: DeConcini and Mariposa\./);
  assert.ok(!faq(deconcini, 'nogales-deconcini', 'en', { pages: new Set(['nogales-deconcini']) }).some((item) => item.q.startsWith('Which')));
  assert.ok(!faq({ ...otay, port_number: '250201', name: 'Andrade' }, 'andrade', 'en').some((item) => item.q.startsWith('Which')));
  assert.ok(!faq(otay, null, 'en').some((item) => item.q.startsWith('Which')));
});

test('Spanish same-city answers name crossings as the Spanish city report does and link /cruce/ and /ciudad/', () => {
  const bota = { ...otay, port_number: '240201', name: 'El Paso - Bridge of the Americas (BOTA)' };
  const juarez = (lang) => faq(bota, 'el-paso-bridge-of-the-americas-bota', lang).find((item) => /conviene|should I use/.test(item.q));
  const es = juarez('es');
  assert.equal(es.q, '¿Qué puente de Ciudad Juárez me conviene?');
  assert.equal(faqText(es.a), 'Border Pulse reporta 4 puentes de Ciudad Juárez hacia EE.UU.: Santa Fe (Paso del Norte), Puente Libre (Córdova de las Américas), Zaragoza (Ysleta) y Lerdo (Stanton, Línea Exprés). Cada cruce tiene sus propios carriles, horario publicado y tiempo de espera; compara el reporte más reciente de CBP de cada uno en el reporte de Ciudad Juárez.');
  assert.deepEqual(es.a.filter((part) => typeof part === 'object'), [
    { text: 'Santa Fe (Paso del Norte)', href: '/cruce/el-paso-paso-del-norte-pdn/' },
    { text: 'Zaragoza (Ysleta)', href: '/cruce/ysleta/' },
    { text: 'Lerdo (Stanton, Línea Exprés)', href: '/cruce/el-paso-stanton-dcl/' },
    { text: 'reporte de Ciudad Juárez', href: '/ciudad/juarez/' },
  ]);
  // English keeps the English labels.
  assert.match(faqText(juarez('en').a), /from Ciudad Juárez: Paso del Norte \(PDN\), Bridge of the Americas \(BOTA\), Ysleta \(Zaragoza\) and Stanton DCL\./);
  const laredo = faq({ ...otay, port_number: '230401', name: 'Laredo - Bridge I' }, 'laredo-bridge-i', 'es').find((item) => item.q.endsWith('me conviene?'));
  assert.equal(faqText(laredo.a), 'Border Pulse reporta 3 puentes de Nuevo Laredo hacia EE.UU.: Puente 1 (Puerta de las Américas), Puente 2 (Juárez-Lincoln) y Puente Colombia (Solidaridad). Cada cruce tiene sus propios carriles, horario publicado y tiempo de espera; compara el reporte más reciente de CBP de cada uno en el reporte de Nuevo Laredo.');
  // A crossing with no Spanish name keeps its label (Los Indios in Matamoros).
  const matamoros = faq(losIndios, 'brownsville-los-indios', 'es').find((item) => item.q.endsWith('me conviene?'));
  assert.match(faqText(matamoros.a), /Puente Nuevo \(Gateway\), Puente Viejo \(B&M\), Los Tomates \(Veterans\) y Los Indios\./);
  for (const item of [es, laredo, matamoros]) assert.doesNotMatch(faqText(item.a), /fast|best|quick|rápid|mejor/i);
});

// San Luis: searchers ask for the line into Mexico, which CBP does not post.
const sanLuisI = {
  port_number: '260801', name: 'San Luis - San Luis I', state: 'AZ', hours: '24 hrs/day', port_status: 'Open',
  lanes: {
    passenger_standard: { status: 'delay', delay_minutes: 40, lanes_open: 4, update_time: 'At 2:00 pm MST' },
    passenger_sentri: { status: 'delay', delay_minutes: 10, lanes_open: 1, update_time: 'At 2:00 pm MST' },
  },
};
const sanLuisII = { ...sanLuisI, port_number: '260802', name: 'San Luis - San Luis II', hours: '9 am-5 pm' };

test('southbound question only where a crossing-specific guide exists, linking it, with no number', () => {
  const en = faq(sanLuisI, 'san-luis-san-luis-i', 'en').find((item) => item.q === 'How do I see the southbound line into Mexico at San Luis?');
  assert.equal(faqText(en.a), 'CBP posts wait times for entering the U.S. only, and no official source posts how long the southbound line into Mexico takes. The closest live reading is the City of San Luis cameras on Main Street, the street you take to Mexico. The southbound line guide links those cameras and the last U-turn before Mexico, at Urtuzuastegui and Main Street.');
  assert.deepEqual(en.a.filter((part) => typeof part === 'object'), [{ text: 'southbound line guide', href: '/blog/southbound-line-san-luis-arizona-to-mexico/' }]);
  const es = faq(sanLuisI, 'san-luis-san-luis-i', 'es').find((item) => item.q === '¿Cómo veo la fila para salir a México en San Luis?');
  assert.equal(faqText(es.a), 'CBP publica la espera solo para entrar a EE.UU.; ninguna fuente oficial publica cuántos minutos tarda la fila para salir a México. Lo más cercano a un dato en vivo son las cámaras de la Ciudad de San Luis sobre Main Street, la calle por la que se sale a México. La guía de la fila para salir a México tiene el enlace a esas cámaras y la última vuelta antes de México, en Urtuzuastegui y Main Street.');
  assert.deepEqual(es.a.filter((part) => typeof part === 'object'), [{ text: 'guía de la fila para salir a México', href: '/blog/fila-para-salir-a-mexico-san-luis-arizona/' }]);
  for (const item of [en, es]) assert.doesNotMatch(faqText(item.a), /\d+\s*(min|minutes|minutos)/i, 'no southbound number');
  // San Luis I has no camera question, so it keeps all six, lanes included.
  for (const lang of ['en', 'es']) {
    const items = faq(sanLuisI, 'san-luis-san-luis-i', lang);
    assert.equal(items.length, 6);
    assert.ok(items.some((item) => /lanes are available|carriles están/.test(item.q)));
  }
  // San Luis II also has a camera question: seven would exceed six, so lanes is dropped there only.
  for (const lang of ['en', 'es']) {
    const items = faq(sanLuisII, 'san-luis-san-luis-ii', lang);
    assert.equal(items.length, 6);
    assert.ok(items.some((item) => /southbound line|fila para salir/.test(item.q)));
    assert.ok(items.some((item) => /live camera|cámara en vivo/.test(item.q)));
    assert.ok(!items.some((item) => /lanes are available|carriles están/.test(item.q)));
  }
  // Every other crossing, San Ysidro and Otay Mesa included, gets no southbound question.
  for (const [crossing, slug] of [[otay, 'otay-mesa'], [{ ...otay, port_number: '250401', name: 'San Ysidro' }, 'san-ysidro'], [deconcini, 'nogales-deconcini'], [losIndios, 'brownsville-los-indios']]) {
    for (const lang of ['en', 'es']) assert.ok(!faq(crossing, slug, lang).some((item) => /southbound|salir a México/.test(item.q)), `${slug} ${lang}`);
  }
});

test('keeps the historical pattern, at most six questions, and one plain text for both places', () => {
  for (const lang of ['en', 'es']) {
    for (const [crossing, slug] of [[otay, 'otay-mesa'], [deconcini, 'nogales-deconcini'], [losIndios, 'brownsville-los-indios'], [sanLuisI, 'san-luis-san-luis-i'], [sanLuisII, 'san-luis-san-luis-ii']]) {
      const items = faq(crossing, slug, lang);
      assert.ok(items.length <= 6, `${slug} ${lang}: ${items.length} questions`);
      assert.ok(items.some((item) => /historical wait pattern|patrón histórico/.test(item.q)), `${slug} ${lang}: historical item`);
      const schema = crossingFaqJsonLd(items);
      assert.equal(schema['@type'], 'FAQPage');
      assert.deepEqual(schema.mainEntity.map((entry) => entry.name), items.map((item) => item.q));
      // The visible list renders each part's text in order; the schema has the same words.
      assert.deepEqual(schema.mainEntity.map((entry) => entry.acceptedAnswer.text),
        items.map((item) => item.a.map((part) => (typeof part === 'string' ? part : part.text)).join('')));
      const words = JSON.stringify(schema);
      assert.doesNotMatch(words, /\u2014/, 'no em dashes');
      assert.doesNotMatch(words, /\bsafe\b|\bsegur[oa]s?\b/i, 'never describes a place as safe');
    }
  }
  assert.match(answer(faq(otay, 'otay-mesa', 'es'), '¿Qué muestra'), /alrededor de la 1 a\. m\. en Otay Mesa \(mediana de 25 min\)/);
  assert.ok(!faq(otay, 'otay-mesa', 'en', { aggregate: { overall_best_hour: null } }).some((item) => /historical/.test(item.q)));
});

test('the page and the prerender both build the FAQ from the shared module', () => {
  const page = fs.readFileSync(new URL('../src/pages/CrossingDetail.jsx', import.meta.url), 'utf8');
  const list = fs.readFileSync(new URL('../src/components/crossing/CrossingFaq.jsx', import.meta.url), 'utf8');
  const prerender = fs.readFileSync(new URL('./prerender.mjs', import.meta.url), 'utf8');
  // The page loads the visible list on demand; the list renders the shared module's parts.
  assert.match(page, /import\('@\/components\/crossing\/CrossingFaq'\)/);
  assert.match(page, /<CrossingFaq\b/);
  assert.match(list, /import \{ crossingFaq \} from '@\/lib\/crossingFaq'/);
  assert.match(list, /typeof part === 'string'\) return part/);
  assert.match(list, /\{part\.text\}<\/a>/);
  assert.match(list, /\{part\.text\}<\/Link>/);
  assert.match(prerender, /import \{ crossingFaq, crossingFaqJsonLd \} from '\.\.\/src\/lib\/crossingFaq\.js'/);
  for (const source of [page, list, prerender]) assert.doesNotMatch(source, /function faqItems/);
});

test('built crossing pages are checked against the shared FAQ', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-faq-'));
  try {
    const data = path.join(dir, 'data');
    fs.mkdirSync(path.join(data, 'aggregates'), { recursive: true });
    fs.writeFileSync(path.join(data, 'crossings.json'), JSON.stringify({ fetched_at: fetchedAt, crossings: [otay] }));
    fs.writeFileSync(path.join(data, 'aggregates', 'otay-mesa.json'), JSON.stringify(aggregate));
    const write = (prefix, lang, schema) => {
      fs.mkdirSync(path.join(dir, 'dist', prefix, 'otay-mesa'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'dist', prefix, 'otay-mesa', 'index.html'), script(schema));
    };
    const pages = new Set(['otay-mesa']);
    for (const [prefix, lang] of [['crossing', 'en'], ['cruce', 'es']]) {
      write(prefix, lang, crossingFaqJsonLd(crossingFaq(otay, { lang, slug: 'otay-mesa', aggregate, fetchedAt, pages })));
    }
    assert.equal(checkBuiltCrossingFaqs(path.join(dir, 'dist'), data), 2);
    write('cruce', 'es', crossingFaqJsonLd(crossingFaq(otay, { lang: 'en', slug: 'otay-mesa', aggregate, fetchedAt, pages })));
    assert.throws(() => checkBuiltCrossingFaqs(path.join(dir, 'dist'), data), /\/cruce\/otay-mesa\/: FAQPage differs from the visible FAQ/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
