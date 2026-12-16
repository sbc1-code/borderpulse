import { useContext, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Copy, Mail } from 'lucide-react';
import { LangContext } from '@/lib/LangContext';
import {
  LEAD_INBOX, NOTE_MAX, TREATMENTS, TIMINGS,
  validateRequest, buildRequestEmail, mailtoUrl,
} from '@/lib/clinicRequest';

// "Ask a Juárez clinic" request form for the medical guides. Place it after the
// guide's main answer, never above it. Submitting opens the visitor's email app
// with a draft addressed to LEAD_INBOX. Keep form interactions and the
// selected treatment out of analytics, even if the draft is abandoned.

const STRINGS = {
  en: {
    heading: {
      dental: 'Ask a Juárez dentist about your visit',
      medical: 'Ask a Juárez clinic about your visit',
      pharmacy: 'Want a doctor to see you in Juárez?',
    },
    intro: 'Tell us what you need and when. We read each request and, when a clinic in Ciudad Juárez offers that treatment, pass it on so the clinic can reply to you with availability and prices.',
    name: 'Your name',
    replyBy: 'How should the clinic reply?',
    email: 'Email',
    whatsapp: 'WhatsApp',
    whatsappNumber: 'WhatsApp number, with country code',
    treatment: 'What do you need?',
    timing: 'When are you thinking of going?',
    choose: 'Choose one',
    note: 'Anything else the clinic should know? (optional)',
    noteHint: 'No diagnoses or medical records, please. The treatment type is enough for a first reply.',
    consent: 'I agree that BorderPulse may share this request with a clinic in Ciudad Juárez that offers this treatment so it can reply to me.',
    submit: 'Write the email',
    privacy: `Your email app opens a draft addressed to ${LEAD_INBOX}. Review it before you send it. BorderPulse does not provide medical care or vouch for any clinic.`,
    privacyLink: 'Privacy',
    errors: {
      name: 'Add your name.',
      replyBy: 'Choose how the clinic should reply.',
      whatsapp: 'Add a WhatsApp number with 10 to 15 digits.',
      treatment: 'Choose what you need.',
      timing: 'Choose when you plan to go.',
      note: `Keep the note under ${NOTE_MAX} characters.`,
      consent: 'Check the box so we can pass your request to a clinic.',
    },
    opened: 'Your email app should be open with the request. Press Send there to reach us.',
    noApp: `No email app? Copy the request and send it to ${LEAD_INBOX}.`,
    copy: 'Copy the request',
    copied: 'Request copied.',
    copyFailed: `Copy failed. Email ${LEAD_INBOX} with the details above.`,
  },
  es: {
    heading: {
      dental: 'Pregunta a un dentista en Juárez por tu visita',
      medical: 'Pregunta a una clínica en Juárez por tu visita',
      pharmacy: '¿Quieres que te vea un médico en Juárez?',
    },
    intro: 'Dinos qué necesitas y cuándo. Leemos cada solicitud y, si una clínica de Ciudad Juárez ofrece ese tratamiento, se la pasamos para que te responda con disponibilidad y precios.',
    name: 'Tu nombre',
    replyBy: '¿Cómo quieres que te responda la clínica?',
    email: 'Correo',
    whatsapp: 'WhatsApp',
    whatsappNumber: 'Número de WhatsApp, con código de país',
    treatment: '¿Qué necesitas?',
    timing: '¿Cuándo piensas ir?',
    choose: 'Elige una opción',
    note: '¿Algo más que deba saber la clínica? (opcional)',
    noteHint: 'Por favor no incluyas diagnósticos ni expedientes médicos. El tipo de tratamiento basta para una primera respuesta.',
    consent: 'Acepto que BorderPulse comparta esta solicitud con una clínica de Ciudad Juárez que ofrezca este tratamiento para que me responda.',
    submit: 'Escribir el correo',
    privacy: `Tu app de correo abre un borrador dirigido a ${LEAD_INBOX}. Revísalo antes de enviarlo. BorderPulse no brinda atención médica ni avala a ninguna clínica.`,
    privacyLink: 'Privacidad',
    errors: {
      name: 'Escribe tu nombre.',
      replyBy: 'Elige cómo quieres que te responda la clínica.',
      whatsapp: 'Escribe un número de WhatsApp de 10 a 15 dígitos.',
      treatment: 'Elige qué necesitas.',
      timing: 'Elige cuándo piensas ir.',
      note: `La nota debe tener menos de ${NOTE_MAX} caracteres.`,
      consent: 'Marca la casilla para que podamos pasar tu solicitud a una clínica.',
    },
    opened: 'Tu app de correo debería estar abierta con la solicitud. Presiona Enviar ahí para que nos llegue.',
    noApp: `¿No tienes app de correo? Copia la solicitud y envíala a ${LEAD_INBOX}.`,
    copy: 'Copiar la solicitud',
    copied: 'Solicitud copiada.',
    copyFailed: `No se pudo copiar. Escribe a ${LEAD_INBOX} con los datos de arriba.`,
  },
};

const fieldClass = 'mt-1 w-full rounded-md border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100';
const labelClass = 'block text-sm font-medium text-slate-900 dark:text-white';
const errorClass = 'mt-1 text-xs font-medium text-rose-700 dark:text-rose-200';
const hidden = { position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' };

export default function ClinicRequest({ topic = 'medical' }) {
  const lang = useContext(LangContext) || 'en';
  const es = lang === 'es';
  const t = STRINGS[es ? 'es' : 'en'];
  const { slug = '' } = useParams();
  const startedAt = useRef(0);
  const [fields, setFields] = useState({ name: '', replyBy: 'email', whatsapp: '', treatment: '', timing: '', note: '', consent: false, website: '' });
  const [errors, setErrors] = useState([]);
  const [sent, setSent] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');

  const start = () => {
    if (startedAt.current) return;
    startedAt.current = Date.now();
  };
  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFields((f) => ({ ...f, [key]: value }));
  };
  const err = (key) => errors.includes(key) && <p className={errorClass} id={`cr-${key}-err`}>{t.errors[key]}</p>;
  const described = (key) => (errors.includes(key) ? `cr-${key}-err` : undefined);

  const submit = (e) => {
    e.preventDefault();
    const elapsedMs = startedAt.current ? Date.now() - startedAt.current : 0;
    const result = validateRequest(fields, { elapsedMs });
    if (result.spam) {
      setSent({ body: '' });
      return;
    }
    setErrors(result.errors);
    if (!result.ok) return;
    const email = buildRequestEmail(fields, { lang, slug });
    setSent(email);
    window.location.href = mailtoUrl(email);
  };

  const copyRequest = async () => {
    try {
      await navigator.clipboard.writeText(`${sent.subject}\n\n${sent.body}`);
      setCopyStatus(t.copied);
    } catch {
      setCopyStatus(t.copyFailed);
    }
  };

  // An offline fallback can be the cached homepage. Only render fields in
  // the protected production document generated for clinic guides.
  if (import.meta.env.PROD && !document.querySelector('meta[name="clinic-page"]')) {
    return <p role="status">{es ? 'Vuelve a cargar la guía con conexión para abrir el formulario.' : 'Reload the guide online to open the form.'}</p>;
  }

  return (
    <section
      className="not-prose my-6 rounded-xl border border-slate-200 bg-white/80 p-4 dark:border-gray-700 dark:bg-gray-900/50 sm:p-5"
      aria-labelledby="clinic-request-heading"
      data-clinic-request={topic}
    >
      <h2 id="clinic-request-heading" className="text-lg font-bold leading-snug text-slate-950 dark:text-white">
        {t.heading[topic] || t.heading.medical}
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.intro}</p>

      {sent ? (
        <div className="mt-4" role="status">
          <p className="text-sm font-medium text-slate-900 dark:text-white">{t.opened}</p>
          {sent.body && (
            <>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t.noApp}</p>
              <button type="button" onClick={copyRequest} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-gray-600 dark:text-slate-200 dark:hover:bg-gray-800">
                <Copy aria-hidden="true" className="h-4 w-4" />{t.copy}
              </button>
              {copyStatus && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{copyStatus}</p>}
            </>
          )}
        </div>
      ) : (
        <form className="mt-4 space-y-4" onSubmit={submit} onFocus={start} noValidate lang={lang}>
          <div>
            <label className={labelClass} htmlFor="cr-name">{t.name}</label>
            <input id="cr-name" className={fieldClass} value={fields.name} onChange={set('name')} autoComplete="name" maxLength={80} aria-invalid={errors.includes('name')} aria-describedby={described('name')} />
            {err('name')}
          </div>

          <fieldset>
            <legend className={labelClass}>{t.replyBy}</legend>
            <div className="mt-1 flex flex-wrap gap-4">
              {['email', 'whatsapp'].map((id) => (
                <label key={id} className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
                  <input type="radio" name="cr-reply" value={id} checked={fields.replyBy === id} onChange={set('replyBy')} />
                  {t[id]}
                </label>
              ))}
            </div>
            {err('replyBy')}
          </fieldset>

          {fields.replyBy === 'whatsapp' && (
            <div>
              <label className={labelClass} htmlFor="cr-whatsapp">{t.whatsappNumber}</label>
              <input id="cr-whatsapp" type="tel" inputMode="tel" className={fieldClass} value={fields.whatsapp} onChange={set('whatsapp')} autoComplete="tel" maxLength={20} placeholder="+1 915 555 0123" aria-invalid={errors.includes('whatsapp')} aria-describedby={described('whatsapp')} />
              {err('whatsapp')}
            </div>
          )}

          <div>
            <label className={labelClass} htmlFor="cr-treatment">{t.treatment}</label>
            <select id="cr-treatment" className={fieldClass} value={fields.treatment} onChange={set('treatment')} aria-invalid={errors.includes('treatment')} aria-describedby={described('treatment')}>
              <option value="">{t.choose}</option>
              {TREATMENTS.map((o) => <option key={o.id} value={o.id}>{o[es ? 'es' : 'en']}</option>)}
            </select>
            {err('treatment')}
          </div>

          <div>
            <label className={labelClass} htmlFor="cr-timing">{t.timing}</label>
            <select id="cr-timing" className={fieldClass} value={fields.timing} onChange={set('timing')} aria-invalid={errors.includes('timing')} aria-describedby={described('timing')}>
              <option value="">{t.choose}</option>
              {TIMINGS.map((o) => <option key={o.id} value={o.id}>{o[es ? 'es' : 'en']}</option>)}
            </select>
            {err('timing')}
          </div>

          <div>
            <label className={labelClass} htmlFor="cr-note">{t.note}</label>
            <textarea id="cr-note" rows={3} className={fieldClass} value={fields.note} onChange={set('note')} maxLength={NOTE_MAX} aria-describedby={described('note') || 'cr-note-hint'} />
            <p id="cr-note-hint" className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t.noteHint}</p>
            {err('note')}
          </div>

          {/* Spam trap: hidden from people and screen readers, bots fill it. */}
          <div style={hidden} aria-hidden="true">
            <label htmlFor="cr-website">Website</label>
            <input id="cr-website" tabIndex={-1} autoComplete="off" value={fields.website} onChange={set('website')} />
          </div>

          <div>
            <label className="flex items-start gap-2 text-sm text-slate-800 dark:text-slate-200">
              <input type="checkbox" className="mt-1" checked={fields.consent} onChange={set('consent')} aria-invalid={errors.includes('consent')} aria-describedby={described('consent')} />
              <span>{t.consent}</span>
            </label>
            {err('consent')}
          </div>

          <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            <Mail aria-hidden="true" className="h-4 w-4" />{t.submit}
          </button>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t.privacy}{' '}
            <a href={es ? '/privacidad/#clinic-requests' : '/privacy/#clinic-requests'} className="underline">{t.privacyLink}</a>
          </p>
        </form>
      )}
    </section>
  );
}
