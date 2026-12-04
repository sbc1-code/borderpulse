import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import { cameraSourceFor, camerasFor } from '@/lib/cameras';
import { track } from '@/lib/analytics';

export default function CrossingCameras({ crossing, language }) {
  const [active, setActive] = useState(null);
  const [imageVersion, setImageVersion] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [stillsVersion, setStillsVersion] = useState(() => Date.now());
  const [stillErrors, setStillErrors] = useState({});
  const cameras = camerasFor(crossing.port_number);
  const source = cameraSourceFor(crossing.port_number);
  if (!cameras.length) return null;
  const es = language === 'es';
  const selected = cameras.find(c => c.id === active);
  if (source.stills) return (
    <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900" aria-label={es ? 'Cámaras del puente' : 'Bridge cameras'}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white"><Camera className="h-5 w-5" />{es ? 'Cámaras del puente ahora' : 'Bridge cameras now'}</h2>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{es ? `Imágenes fijas que publica ${source.owner}. La orientación no identifica tu carril; compara con la espera de CBP arriba.` : `Still images published by the ${source.owner}. Orientation does not identify your lane; compare with the CBP wait above.`}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {cameras.map(camera => (
          <figure key={camera.id} className="m-0">
            {stillErrors[camera.id]
              ? <p role="status" className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 p-4 text-center text-sm text-slate-700 dark:bg-gray-800 dark:text-slate-300">{es ? 'Imagen no disponible ahora.' : 'Image unavailable right now.'}</p>
              : <img key={`${camera.id}:${stillsVersion}`} src={`${camera.imageUrl}?v=${stillsVersion}`} alt={`${crossing.name}: ${es ? camera.es : camera.en}`} width="640" height="360" loading="lazy" decoding="async" className="aspect-video w-full rounded-lg bg-slate-50 object-cover dark:bg-gray-800" onError={() => setStillErrors(prev => ({ ...prev, [camera.id]: true }))} />}
            <figcaption className="mt-1 text-xs text-slate-600 dark:text-slate-400">{es ? camera.es : camera.en}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <button type="button" className="min-h-11 text-sm font-medium text-emerald-800 underline dark:text-emerald-300" onClick={() => {
          setStillsVersion(Date.now());
          setStillErrors({});
          track('camera-open', { port: String(crossing.port_number), camera: 'stills-refresh' });
        }}>{es ? 'Actualizar imágenes' : 'Refresh images'}</button>
        <span className="text-xs text-slate-500 dark:text-slate-400">{es ? 'Cargadas a las ' : 'Loaded at '}{new Date(stillsVersion).toLocaleTimeString(es ? 'es-MX' : 'en-US', { hour: 'numeric', minute: '2-digit' })}</span>
        <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-emerald-700 underline dark:text-emerald-400">{es ? `Página oficial de cámaras: ${source.owner}` : `Official camera page: ${source.owner}`}</a>
      </div>
    </section>
  );
  return (
    <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900" aria-label={es ? 'Cámaras del cruce' : 'Crossing cameras'}>
      <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white"><Camera className="h-5 w-5" />{source.kind === 'approach' ? (es ? 'Cámaras de acceso vial' : 'Road approach cameras') : source.kind === 'external' ? (es ? 'Fuente oficial de cámaras' : 'Official camera source') : (es ? 'Mira la fila' : 'See the line')}</h2>
      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{source.kind === 'approach' ? (es ? 'Caltrans muestra vías del lado estadounidense cerca de este cruce. Estas vistas no muestran la fila de inspección hacia EE. UU. desde México.' : 'Caltrans shows U.S. roads near this crossing. These views do not show the inspection queue from Mexico into the U.S.') : source.kind === 'external' ? (es ? `Consulta las cámaras en la página de ${source.owner}. Se abre fuera de BorderPulse; el acceso y la disponibilidad dependen de la fuente.` : `View cameras on the ${source.owner} website. It opens outside BorderPulse; access and availability depend on the source.`) : (es ? `Vistas públicas de ${source.owner}. La orientación no identifica tu carril; verifica la imagen y la hora. La transmisión puede estar fuera de servicio.` : `Public views from ${source.owner}. Orientation does not identify your lane; check the image and time. Streams may be unavailable.`)}</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={es ? 'Seleccionar cámara' : 'Select camera'}>
        {cameras.map(camera => (
          camera.kind === 'external' ? <a key={camera.id} href={camera.watchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-emerald-800 underline dark:border-gray-600 dark:text-emerald-300">{es ? camera.es : camera.en}</a> :
          <button key={camera.id} type="button" aria-pressed={camera.id === active} className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-900 dark:border-gray-600 dark:text-white hover:bg-slate-100 dark:hover:bg-gray-800" onClick={() => {
            setActive(camera.id);
            setImageVersion(Date.now());
            setImageError(false);
            track('camera-open', { port: String(crossing.port_number), camera: camera.id });
          }}>{es ? camera.es : camera.en}</button>
        ))}
        {selected && <button type="button" className="min-h-11 px-3 text-sm underline text-slate-600 dark:text-slate-300" onClick={() => setActive(null)}>{es ? 'Cerrar cámara' : 'Close camera'}</button>}
      </div>
      {source.kind !== 'external' && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{source.kind === 'approach' ? (es ? 'Seleccionar una vista carga una imagen de Caltrans. Verifica la hora en la imagen; puede ser anterior a la actualización del sitio.' : 'Selecting a view loads a Caltrans snapshot. Check the time on the image; it can be older than the site update.') : (es ? `Seleccionar una vista carga el reproductor de ${source.provider} y conecta tu navegador con ese servicio.` : `Selecting a view loads the ${source.provider} player and connects your browser to that service.`)}</p>}
      {selected && <div className="mt-3">
        {selected.imageUrl ? <>
          {imageError ? <p role="status" className="rounded-lg bg-slate-100 p-4 text-sm text-slate-700 dark:bg-gray-800 dark:text-slate-300">{es ? 'Imagen no disponible. Abre el visor de Caltrans debajo.' : 'Camera image unavailable. Open the Caltrans viewer below.'}</p> : <img key={`${selected.id}:${imageVersion}`} src={`${selected.imageUrl}?v=${imageVersion}`} alt={`${crossing.name}: ${es ? selected.es : selected.en}`} className="mx-auto max-h-96 w-full rounded-lg bg-slate-50 object-contain dark:bg-gray-800" onError={() => setImageError(true)} />}
          <button type="button" className="mr-3 mt-2 min-h-11 text-sm font-medium text-emerald-800 underline dark:text-emerald-300" onClick={() => { setImageVersion(Date.now()); setImageError(false); }}>{es ? 'Actualizar imagen' : 'Refresh image'}</button>
        </> : <iframe key={selected.id} src={selected.embedUrl} title={`${crossing.name}: ${es ? selected.es : selected.en}`} className="aspect-video w-full rounded-lg border-0" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
        <a href={selected.watchUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm text-emerald-700 underline dark:text-emerald-400">{selected.imageUrl ? (es ? 'Abrir visor de video en Caltrans' : 'Open the Caltrans video viewer') : (es ? `Si no carga, abrir en ${source.provider}` : `If playback fails, open on ${source.provider}`)}</a>
      </div>}
      {source.kind !== 'external' && <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-emerald-700 underline dark:text-emerald-400">{es ? 'Ver directorio oficial de cámaras' : 'View the official camera directory'}</a>}
    </section>
  );
}
