'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface HeatClick { selector: string | null; rx: number | null; ry: number | null; x: number; y: number; page_h: number | null; label: string | null }
export interface HeatScroll { depth: number; page_h: number }

const WIDTHS: Record<string, number> = { desktop: 1280, tablet: 820, mobile: 390 };
const HEIGHTS: Record<string, number> = { desktop: 800, tablet: 1000, mobile: 760 };
const MAX_CANVAS_H = 16000;
const LAYER_ID = 'lda-heat-layer';

/** Degradado azul → verde → amarillo → rojo (256 colores). */
function palette(): Uint8ClampedArray {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#2b6cff');
  g.addColorStop(0.35, '#00d68f');
  g.addColorStop(0.6, '#ffe14d');
  g.addColorStop(0.8, '#ff9b2f');
  g.addColorStop(1, '#ff2a2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1, 256);
  return ctx.getImageData(0, 0, 1, 256).data;
}

/**
 * Muestra la página real dentro de un marco, con el ancho del dispositivo elegido, y pinta
 * encima los clics (mapa de calor) o hasta dónde baja la gente.
 */
export function HeatmapViewer({ path, device, mode, clicks, scrolls }: { path: string; device: string; mode: 'clics' | 'scroll'; clicks: HeatClick[]; scrolls: HeatScroll[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [placed, setPlaced] = useState({ exact: 0, approx: 0 });
  const width = WIDTHS[device] || 1280;
  const height = HEIGHTS[device] || 800;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const draw = useCallback(() => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    const win = frame?.contentWindow;
    if (!doc || !win || !doc.body) return;

    const old = doc.getElementById(LAYER_ID);
    if (old) old.style.height = '0px'; // que la capa no cuente al medir la página
    const docW = doc.documentElement.clientWidth || width;
    const docH = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
    const k = Math.min(device === 'desktop' ? 0.5 : 1, MAX_CANVAS_H / docH); // resolución del dibujo
    if (!doc.getElementById('lda-heat-style')) {
      // Sin aviso de cookies tapando la página
      const style = doc.createElement('style');
      style.id = 'lda-heat-style';
      style.textContent = '[aria-label="Aviso de cookies"]{display:none!important}';
      doc.body.appendChild(style);
    }
    let layer = doc.getElementById(LAYER_ID) as HTMLCanvasElement | null;
    if (!layer) {
      layer = doc.createElement('canvas');
      layer.id = LAYER_ID;
      doc.body.appendChild(layer);
    }
    layer.width = Math.max(1, Math.round(docW * k));
    layer.height = Math.max(1, Math.round(docH * k));
    layer.setAttribute(
      'style',
      `position:absolute;left:0;top:0;width:${docW}px;height:${docH}px;pointer-events:none;z-index:2147483646;mix-blend-mode:normal`
    );
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, layer.width, layer.height);
    const colors = palette();

    if (mode === 'scroll') {
      if (scrolls.length === 0) return;
      const depths = scrolls.map((s) => (s.page_h > 0 ? (s.depth / s.page_h) * docH : 0)).sort((a, b) => a - b);
      const share = (y: number) => {
        // proporción de visitas que llegaron a ver el píxel y
        let lo = 0;
        let hi = depths.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (depths[mid] < y) lo = mid + 1;
          else hi = mid;
        }
        return (depths.length - lo) / depths.length;
      };
      const step = 8;
      for (let y = 0; y < docH; y += step) {
        const p = share(y);
        const i = Math.round(p * 255) * 4;
        ctx.fillStyle = `rgba(${colors[i]},${colors[i + 1]},${colors[i + 2]},${0.18 + (1 - p) * 0.3})`;
        ctx.fillRect(0, y * k, layer.width, Math.ceil(step * k) + 1);
      }
      ctx.font = `bold ${Math.round(15 * Math.max(k, 0.6))}px system-ui, sans-serif`;
      for (const mark of [0.75, 0.5, 0.25]) {
        let lo = 0;
        let hi = docH;
        while (hi - lo > 4) {
          const mid = (lo + hi) / 2;
          if (share(mid) >= mark) lo = mid;
          else hi = mid;
        }
        if (lo <= 10 || lo >= docH - 10) continue;
        const yy = lo * k;
        ctx.fillStyle = 'rgba(0,0,0,.85)';
        ctx.fillRect(0, yy - 1, layer.width, 2);
        const text = `${Math.round(mark * 100)} % de las visitas llega hasta aquí`;
        const tw = ctx.measureText(text).width;
        ctx.fillRect(8, yy - 26 * Math.max(k, 0.6), tw + 16, 24 * Math.max(k, 0.6));
        ctx.fillStyle = '#fff';
        ctx.fillText(text, 16, yy - 9 * Math.max(k, 0.6));
      }
      return;
    }

    // Clics: se ubica cada uno sobre su elemento; si ya no existe, por su posición guardada
    let exact = 0;
    let approx = 0;
    const points: [number, number][] = [];
    for (const c of clicks) {
      let x: number | null = null;
      let y: number | null = null;
      if (c.selector && c.rx !== null && c.ry !== null) {
        try {
          const el = doc.querySelector(c.selector);
          const r = el?.getBoundingClientRect();
          if (r && r.width > 0 && r.height > 0) {
            x = r.left + win.scrollX + c.rx * r.width;
            y = r.top + win.scrollY + c.ry * r.height;
            exact++;
          }
        } catch {}
      }
      if (x === null || y === null) {
        x = c.x * docW;
        y = c.page_h ? (c.y / c.page_h) * docH : c.y;
        approx++;
      }
      points.push([x * k, y * k]);
    }
    setPlaced({ exact, approx });
    if (points.length === 0) return;

    const radius = Math.max(8, (device === 'mobile' ? 22 : 30) * k);
    const intensity = document.createElement('canvas');
    intensity.width = layer.width;
    intensity.height = layer.height;
    const ictx = intensity.getContext('2d')!;
    const alpha = Math.min(0.5, Math.max(0.04, 6 / Math.sqrt(points.length)));
    for (const [px, py] of points) {
      const g = ictx.createRadialGradient(px, py, 0, px, py, radius);
      g.addColorStop(0, `rgba(0,0,0,${alpha})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ictx.fillStyle = g;
      ictx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    }
    const img = ictx.getImageData(0, 0, intensity.width, intensity.height);
    const d = img.data;
    let max = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > max) max = d[i];
    if (max === 0) return;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (!a) continue;
      const v = a / max;
      const j = Math.min(255, Math.round(v * 255)) * 4;
      d[i] = colors[j];
      d[i + 1] = colors[j + 1];
      d[i + 2] = colors[j + 2];
      d[i + 3] = Math.round(Math.min(0.85, 0.25 + v * 0.75) * 255);
    }
    ctx.putImageData(img, 0, 0);
  }, [clicks, scrolls, mode, device, width]);

  // El marco puede terminar de cargar antes de que la página del panel esté lista:
  // se escucha el evento y, si ya cargó, se prepara de una vez.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const timers: number[] = [];
    const prepare = () => {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) {
        setStatus('error');
        return;
      }
      if (!doc.documentElement.dataset.ldaHeat) {
        // Sin navegar al hacer clic dentro del marco
        doc.documentElement.dataset.ldaHeat = '1';
        doc.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
        }, true);
      }
      setStatus('ready');
      // Espera a que carguen fuentes e imágenes para ubicar bien los clics
      draw();
      timers.push(window.setTimeout(draw, 800), window.setTimeout(draw, 2500));
    };
    frame.addEventListener('load', prepare);
    timers.push(window.setTimeout(() => {
      try {
        if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow?.location.href !== 'about:blank') prepare();
      } catch {
        setStatus('error');
      }
    }, 0));
    return () => {
      frame.removeEventListener('load', prepare);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [draw]);

  return (
    <div className="min-w-0 space-y-2">
      <div ref={wrapRef} className="w-full overflow-hidden rounded-2xl border border-black/10 bg-neutral-100" style={{ height: height * scale }}>
        <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
          <iframe
            ref={frameRef}
            src={path}
            title={`Vista de ${path}`}
            width={width}
            height={height}
            className="block border-0 bg-white"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
        <span>
          {status === 'loading' && 'Cargando la página…'}
          {status === 'error' && 'No se pudo abrir la página en el marco.'}
          {status === 'ready' && (mode === 'clics'
            ? `Desplázate dentro de la página para ver todo el mapa.${placed.approx ? ` ${placed.approx} clics ubicados por posición aproximada.` : ''}`
            : 'Desplázate dentro de la página: los colores muestran qué parte de las visitas llega a ver cada zona.')}
        </span>
        <button type="button" onClick={draw} className="rounded-full border border-black/15 bg-white px-3 py-1 font-semibold text-neutral-700 hover:border-black/40">
          Volver a dibujar
        </button>
      </div>
    </div>
  );
}
