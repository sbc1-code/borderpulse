// Clinic request form logic (Juárez medical guides). Pure functions only, no
// imports, so node --test can load this file directly.
//
// How a request travels today: the form builds an email to LEAD_INBOX and opens
// the visitor's own email app (mailto). Nothing leaves the browser until the
// visitor presses Send there, so the site still has no server that stores
// personal data. If a form endpoint is added later, it can post the same
// payload that buildRequestEmail() formats.

export const LEAD_INBOX = 'hello@borderpulse.com';
export const NOTE_MAX = 500;
// A person needs a few seconds to fill the form. Faster than this is a bot.
export const MIN_FILL_MS = 3000;

export const TREATMENTS = [
  { id: 'dental-checkup', en: 'Dental cleaning or checkup', es: 'Limpieza o revisión dental' },
  { id: 'dental-restorative', en: 'Fillings, crowns or root canal', es: 'Resinas, coronas o endodoncia' },
  { id: 'dental-implants', en: 'Implants, bridges or dentures', es: 'Implantes, puentes o dentaduras' },
  { id: 'doctor', en: 'Doctor or specialist visit', es: 'Consulta con médico o especialista' },
  { id: 'pharmacy-consult', en: 'Doctor’s office at a pharmacy', es: 'Consultorio de farmacia' },
  { id: 'other', en: 'Something else', es: 'Otro' },
];

export const TIMINGS = [
  { id: 'this-week', en: 'This week', es: 'Esta semana' },
  { id: 'this-month', en: 'This month', es: 'Este mes' },
  { id: '1-3-months', en: 'In 1 to 3 months', es: 'En 1 a 3 meses' },
  { id: 'not-sure', en: 'Not sure yet', es: 'Aún no sé' },
];

export const REPLY_BY = ['email', 'whatsapp'];

const label = (list, id, lang) => list.find((o) => o.id === id)?.[lang === 'es' ? 'es' : 'en'] || '';

// Keeps digits and a leading +. A WhatsApp number needs 10 to 15 digits.
export function cleanPhone(value) {
  const raw = String(value || '').trim();
  const digits = raw.replace(/\D/g, '');
  return (raw.startsWith('+') ? '+' : '') + digits;
}

// Returns { ok, errors, spam }. Errors are field ids; the form maps them to text.
// `spam` is true when the hidden field was filled or a complete form was sent
// faster than a person can fill it;
// the form then shows the normal confirmation and sends nothing.
export function validateRequest(fields = {}, { elapsedMs = Infinity } = {}) {
  if (String(fields.website || '').trim()) return { ok: false, errors: [], spam: true };
  const errors = [];
  if (!String(fields.name || '').trim()) errors.push('name');
  if (!REPLY_BY.includes(fields.replyBy)) errors.push('replyBy');
  if (fields.replyBy === 'whatsapp') {
    const digits = cleanPhone(fields.whatsapp).replace('+', '');
    if (digits.length < 10 || digits.length > 15) errors.push('whatsapp');
  }
  if (!TREATMENTS.some((t) => t.id === fields.treatment)) errors.push('treatment');
  if (!TIMINGS.some((t) => t.id === fields.timing)) errors.push('timing');
  if (String(fields.note || '').length > NOTE_MAX) errors.push('note');
  if (fields.consent !== true) errors.push('consent');
  if (errors.length) return { ok: false, errors, spam: false };
  // Checked after the fields, so a person who presses the button too early
  // sees what is missing instead of a silent drop.
  if (elapsedMs < MIN_FILL_MS) return { ok: false, errors: [], spam: true };
  return { ok: true, errors, spam: false };
}

// Plain-text email, one field per line, so a request is easy to read and
// forward. Labels stay in the visitor's language.
export function buildRequestEmail(fields, { lang = 'en', slug = '' } = {}) {
  const es = lang === 'es';
  const treatment = label(TREATMENTS, fields.treatment, lang);
  const timing = label(TIMINGS, fields.timing, lang);
  const reply = fields.replyBy === 'whatsapp'
    ? `WhatsApp ${cleanPhone(fields.whatsapp)}`
    : (es ? 'Correo (este mismo correo)' : 'Email (this address)');
  const note = String(fields.note || '').trim().slice(0, NOTE_MAX);
  const subject = es
    ? `Solicitud a clínica en Juárez: ${treatment}`
    : `Juárez clinic request: ${treatment}`;
  const lines = es
    ? [
        'Solicitud desde Border Pulse',
        '',
        `Nombre: ${String(fields.name || '').trim()}`,
        `Responder por: ${reply}`,
        `Tratamiento: ${treatment}`,
        `Cuándo: ${timing}`,
        `Nota: ${note || '(ninguna)'}`,
        '',
        'Acepto que Border Pulse comparta esta solicitud con una clínica de Ciudad Juárez que ofrezca este tratamiento para que me responda.',
        `Página: https://borderpulse.com/blog/${slug}/`,
      ]
    : [
        'Request from Border Pulse',
        '',
        `Name: ${String(fields.name || '').trim()}`,
        `Reply by: ${reply}`,
        `Treatment: ${treatment}`,
        `When: ${timing}`,
        `Note: ${note || '(none)'}`,
        '',
        'I agree that Border Pulse may share this request with a clinic in Ciudad Juárez that offers this treatment so it can reply to me.',
        `Page: https://borderpulse.com/blog/${slug}/`,
      ];
  return { to: LEAD_INBOX, subject, body: lines.join('\n') };
}

export function mailtoUrl({ to, subject, body }) {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
