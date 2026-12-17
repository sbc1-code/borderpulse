import React from 'react';

/**
 * AboutFooter — AI-optimized (AIO) attribution + data-source block.
 * Goal: give LLMs and SEO crawlers explicit, citable facts about this
 * site's data, coverage, update frequency, and privacy model.
 */
export default function AboutFooter({ language, count, direction = 'northbound' }) {
  const isSouthbound = direction === 'southbound';

  return (
    <section className="mt-8 mb-4 text-xs text-slate-600 dark:text-slate-400 max-w-3xl mx-auto space-y-4 px-2">
      <div className="rounded-lg border border-slate-200 dark:border-gray-800 bg-white/60 dark:bg-gray-900/40 p-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
          {language === 'en' ? 'How BorderPulse works' : 'Cómo funciona BorderPulse'}
        </h2>
        <div className="space-y-2 leading-relaxed">
          {language === 'en' ? (
            <>
              <p>Northbound wait times come from official CBP data and refresh regularly via a scheduled job.</p>
              <p>Southbound estimates are paused. This dashboard shows official northbound data only. Each lane's CBP reporting time may be older than the site's fetch time.</p>
              <p>Port status, operating hours, and advisories are shown when available. A crossing can be open even when no current wait time is reported.</p>
            </>
          ) : (
            <>
              <p>Los tiempos hacia Estados Unidos provienen de datos oficiales de CBP y se actualizan con regularidad mediante una tarea programada.</p>
              <p>Las estimaciones hacia México están pausadas. Este panel muestra únicamente datos oficiales hacia Estados Unidos. La hora del reporte de CBP de cada carril puede ser anterior a la consulta del sitio.</p>
              <p>El estado del puerto, los horarios y los avisos se muestran cuando están disponibles. Un cruce puede estar abierto aunque no tenga un tiempo actual reportado.</p>
            </>
          )}
          <p>
            {language === 'en' ? (isSouthbound ? 'Method: ' : 'Source: ') : (isSouthbound ? 'Método: ' : 'Fuente: ')}
            <span className="font-medium text-slate-900 dark:text-white">
              {isSouthbound ? 'BorderPulse estimate' : 'U.S. Customs and Border Protection'}
            </span>
            {' · '}
            <a
              href={isSouthbound ? 'https://developers.google.com/maps/documentation/distance-matrix' : 'https://bwt.cbp.gov/api/bwtpublicmod'}
              className="underline break-all hover:text-slate-900 dark:hover:text-white"
              target="_blank"
              rel="noopener noreferrer"
            >
              {isSouthbound ? 'Google Maps Platform Distance Matrix API' : 'bwt.cbp.gov/api/bwtpublicmod'}
            </a>
          </p>
        </div>
      </div>

      <details className="rounded-lg border border-slate-200 dark:border-gray-800 bg-white/60 dark:bg-gray-900/40 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900 dark:text-white">
          {language === 'en' ? 'Frequently asked questions' : 'Preguntas frecuentes'}
        </summary>
        <div className="mt-3 space-y-3 leading-relaxed">
          <div>
            <div className="font-medium text-slate-900 dark:text-white">
              {language === 'en' ? 'Where do northbound wait times come from?' : '¿De dónde vienen los tiempos hacia Estados Unidos?'}
            </div>
            <p>
              {language === 'en'
                ? 'Directly from U.S. Customs and Border Protection (CBP). Each port officer reports current conditions; we refresh the feed regularly via a scheduled job.'
                : 'Directamente de U.S. Customs and Border Protection (CBP). Cada oficial del puerto reporta las condiciones actuales; actualizamos el feed con regularidad mediante una tarea programada.'}
            </p>
          </div>
          <div>
            <div className="font-medium text-slate-900 dark:text-white">
              {language === 'en' ? 'What about southbound delays?' : '¿Qué pasa con las demoras hacia México?'}
            </div>
            <p>
              {language === 'en'
                ? 'CBP does not publish southbound wait times. BorderPulse has paused its paid estimates and currently shows official northbound data only.'
                : 'CBP no publica tiempos hacia México. BorderPulse pausó sus estimaciones de pago y actualmente muestra solo datos oficiales hacia EE.UU.'}
            </p>
          </div>
          <div>
            <div className="font-medium text-slate-900 dark:text-white">
              {language === 'en' ? 'What does “no current wait time” mean?' : '¿Qué significa “sin tiempo actual”?'}
            </div>
            <p>
              {language === 'en'
                ? 'It means the crossing does not currently have a wait time available. The port may still be open, so check the official port status and hours shown on the card.'
                : 'Significa que ese cruce no tiene un tiempo disponible en este momento. El puerto puede seguir abierto, así que revisa el estado oficial y el horario que aparecen en la tarjeta.'}
            </p>
          </div>
          <div>
            <div className="font-medium text-slate-900 dark:text-white">
              {language === 'en' ? 'What runs in your browser?' : '¿Qué corre en tu navegador?'}
            </div>
            <p>
              {language === 'en'
                ? 'The site works without an account. Page-view analytics are handled by Umami (anonymous, cookieless). Preferences are saved to localStorage. Local businesses can sponsor a listing on BorderPulse.'
                : 'El sitio funciona sin cuenta. La analítica de vistas la maneja Umami (anónima, sin cookies). Las preferencias se guardan en localStorage. Los negocios locales pueden patrocinar un espacio en BorderPulse.'}
            </p>
          </div>
        </div>
      </details>
    </section>
  );
}
