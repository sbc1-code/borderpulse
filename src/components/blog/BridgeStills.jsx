import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { LangContext } from '@/lib/LangContext';
import { cameraSourceFor, camerasFor } from '@/lib/cameras';
import { track } from '@/lib/analytics';

// One bridge's official still images inside a guide (for example the Laredo
// bridge cameras guide), with a refresh button and a link to the crossing page
// for the CBP wait. Only for ports whose camera source publishes stills.
// Props: port (CBP port number), slug (crossing slug), name (display label).
export default function BridgeStills({ port, slug, name }) {
  const lang = useContext(LangContext) || 'en';
  const es = lang === 'es';
  const [version, setVersion] = useState(() => Date.now());
  const [errors, setErrors] = useState({});
  const source = cameraSourceFor(port);
  const cameras = camerasFor(port);
  if (!source?.stills || !cameras.length) return null;
  return (
    <div className="not-prose my-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
      <div className="grid gap-3 sm:grid-cols-2">
        {cameras.map(camera => (
          <figure key={camera.id} className="m-0">
            {errors[camera.id]
              ? <p role="status" className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 p-4 text-center text-sm text-slate-700 dark:bg-gray-800 dark:text-slate-300">{es ? 'Imagen no disponible ahora.' : 'Image unavailable right now.'}</p>
              : <img key={`${camera.id}:${version}`} src={`${camera.imageUrl}?v=${version}`} alt={`${name}: ${es ? camera.es : camera.en}`} width="640" height="360" loading="lazy" decoding="async" className="aspect-video w-full rounded-lg bg-slate-50 object-cover dark:bg-gray-800" onError={() => setErrors(prev => ({ ...prev, [camera.id]: true }))} />}
            <figcaption className="mt-1 text-xs text-slate-600 dark:text-slate-400">{es ? camera.es : camera.en}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <button type="button" className="min-h-11 text-sm font-medium text-emerald-800 underline dark:text-emerald-300" onClick={() => {
          setVersion(Date.now());
          setErrors({});
          track('camera-open', { port: String(port), camera: 'guide-stills-refresh' });
        }}>{es ? 'Actualizar imágenes' : 'Refresh images'}</button>
        <span className="text-xs text-slate-500 dark:text-slate-400">{es ? 'Cargadas a las ' : 'Loaded at '}{new Date(version).toLocaleTimeString(es ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' })}</span>
        <Link to={`/${es ? 'cruce' : 'crossing'}/${slug}/`} onClick={() => track('blog-to-waits', { crossing: slug, placement: 'bridge-stills' })} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-emerald-800 underline dark:text-emerald-300">
          {es ? `Espera de CBP en ${name}` : `CBP wait at ${name}`}<ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{es ? `Imágenes fijas de ${source.owner}. Cambian cuando la ciudad las actualiza.` : `Still images from the ${source.owner}. They change when the city updates them.`}</p>
    </div>
  );
}
