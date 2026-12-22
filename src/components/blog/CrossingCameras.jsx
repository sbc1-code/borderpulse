import { useContext, useState } from 'react';
import { Camera } from 'lucide-react';
import { cameraSourceFor, camerasFor } from '@/lib/cameras';
import { LangContext } from '@/lib/LangContext';
import { track } from '@/lib/analytics';

// A crossing's official camera players inside a guide, from the same list the
// crossing page uses (src/lib/cameras.js). Nothing streams until the reader taps
// a view: each tap loads that one player from its owner's service.
// Usage in MDX: <CrossingCameras port="230302" name="Bridge II" />
// `owner` overrides the owner's name as shown (for a Spanish post).
export default function CrossingCameras({ port, name, owner }) {
  const lang = useContext(LangContext) || 'en';
  const es = lang === 'es';
  const portKey = String(port);
  const [open, setOpen] = useState({});
  const source = cameraSourceFor(portKey);
  const cameras = camerasFor(portKey).filter((c) => c.embedUrl);
  if (!source || !cameras.length) return null;
  const by = owner || source.owner;
  // Spanish joins "de" and "el": "vistas del Fideicomiso", "vistas de la Ciudad".
  const deBy = `de ${by}`.replace(/^de el /, 'del ');
  return (
    <section className="not-prose my-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900" aria-label={es ? `Cámaras de ${name}` : `${name} cameras`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"><Camera aria-hidden="true" className="h-4 w-4" />{es ? `${name}: vistas ${deBy}` : `${name}: views from the ${by}`}</p>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{es ? `Toca una vista para cargar el reproductor de ${source.provider}; eso conecta tu navegador con ese servicio. La transmisión puede estar fuera de servicio.` : `Tap a view to load the ${source.provider} player; that connects your browser to that service. A stream may be down.`}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {cameras.map((camera) => (
          <li key={camera.id}>
            {open[camera.id]
              ? <iframe src={camera.embedUrl} title={`${name}: ${es ? camera.es : camera.en}`} loading="lazy" className="aspect-video w-full rounded-lg border-0 bg-slate-100 dark:bg-gray-800" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              : <button type="button" className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 text-sm font-medium text-emerald-800 hover:bg-slate-100 dark:border-gray-600 dark:bg-gray-800 dark:text-emerald-300 dark:hover:bg-gray-700" onClick={() => {
                setOpen((prev) => ({ ...prev, [camera.id]: true }));
                track('camera-open', { port: portKey, camera: camera.id, placement: 'guide' });
              }}><span>{es ? camera.es : camera.en}</span><span className="text-xs font-normal text-slate-600 dark:text-slate-400">{es ? 'Toca para cargar' : 'Tap to load'}</span></button>}
            <a href={camera.watchUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-xs text-emerald-700 underline dark:text-emerald-400">{es ? `Si no carga, abrir en ${source.provider}` : `If it does not load, open on ${source.provider}`}</a>
          </li>
        ))}
      </ul>
      <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-emerald-700 underline dark:text-emerald-400">{es ? `Página oficial de cámaras ${deBy}` : `Official camera page: ${by}`}</a>
    </section>
  );
}
