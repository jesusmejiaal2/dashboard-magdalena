import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Chart as ChartJS, registerables } from 'chart.js';
import { useLiveData } from './hooks/useLiveData';

ChartJS.register(...registerables);

const num = (v: any) => {
  if (v === null || v === undefined) return 0;
  const n = parseFloat(String(v).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const mapRows = (rawData: any[]) => rawData.map((d: any) => ({
  n: d['Ranking'] || 0,
  nombre: d['Proyecto'] || '',
  proponente: d['Entidad proponente o responsable'] || 'N/A',
  dnp_sector: d['Sector DNP'] || 'N/A',
  lugar: d['Municipio'] || 'N/A',
  pob: num(d['Población']),
  presu: num(d['Presupuesto']),
  estado_actual: d['Categoría estado'] || 'N/A',
  prioridad_ajust: d['Prioridad ajustada'] || 'N/A',
  dimension: d['Tipo de impacto'] || 'N/A',
  puntaje: num(d['Puntaje']),
  oportunidad: d['Oportunidad'] || 'N/A',
  priorizado: (d['Priorizado'] === 'Sí' || d['Priorizado'] === 'Si') ? 'Sí' : 'No',
  rank_prio: d['Ranking priorizado'] ?? '',
  factor: (d['Priorizado'] === 'Sí' || d['Oportunidad'] === 'Para impulsar') ? 0.8 : 0,
}));

const FILTERS = [
  { key: 'priorizado', label: 'Priorizado' },
  { key: 'dimension', label: 'Tipo de impacto' },
  { key: 'dnp_sector', label: 'Sector DNP' },
  { key: 'lugar', label: 'Municipio' },
  { key: 'estado_actual', label: 'Categoría estado' },
  { key: 'prioridad_ajust', label: 'Prioridad ajustada' },
  { key: 'proponente', label: 'Proponente' },
];

const PAL = ['#14448C', '#29ABE2', '#0C6E9E', '#27c08a', '#2E6BC6', '#5B8DEF', '#00bbf9', '#fb8500', '#8ecae6', '#7FB3D5', '#43aa8b', '#9b5de5', '#c77dff'];

const decColors: any = { 'Sin revisar': '#64748b', 'Aprobado': '#10b981', 'Priorizado': '#FFC500', 'En revisión': '#3b82f6', 'Aplazado': '#ef4444' };

const fmtCOP = (n: number) => {
  n = n || 0;
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2).replace('.', ',') + ' B';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(1).replace('.', ',') + ' mil M';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(0) + ' M';
  return '$' + Math.round(n).toLocaleString('es-CO');
};

const fmtFull = (n: number) => '$' + Math.round(n || 0).toLocaleString('es-CO');
const fmtNum = (n: number) => (n || 0).toLocaleString('es-CO');

const fmtAgo = (d: Date | null) => {
  if (!d) return 'ahora';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'hace instantes';
  if (mins === 1) return 'hace 1 min';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  return `hace ${hrs} h`;
};

const shortDim = (d: string) => d;

function pctile(a: number[], p: number) {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

function grp(rows: any[], key: string, vf?: (d: any) => number) {
  const m: Record<string, number> = {};
  rows.forEach(d => {
    const k = d[key] || '(vacío)';
    m[k] = (m[k] || 0) + (vf ? vf(d) : 1);
  });
  return m;
}

ChartJS.defaults.font.family = 'Montserrat';
ChartJS.defaults.font.size = 10;
if (ChartJS.defaults.plugins.tooltip) {
  Object.assign(ChartJS.defaults.plugins.tooltip, {
    borderWidth: 1,
    padding: 10,
    cornerRadius: 8,
  });
}

export default function App() {
  const { rows: liveRows, macroGroups, status: syncStatus, lastSync, errorMsg, refresh: refreshSync } = useLiveData();

  const mappedData = useMemo(() => mapRows(liveRows), [liveRows]);
  const dims = useMemo(() => Array.from(new Set(mappedData.map(x => x.dimension))).sort(), [mappedData]);
  const dimColor = (d: string) => PAL[dims.indexOf(d) % PAL.length] || PAL[0];

  const [decisions, setDecisions] = useState<Record<number, any>>(() => {
    try { const saved = localStorage.getItem('ptr_dec'); return saved ? JSON.parse(saved) : {}; } catch { return {}; }
  });
  useEffect(() => { localStorage.setItem('ptr_dec', JSON.stringify(decisions)); }, [decisions]);

  const act = (e: any, n: number, state: string, comment = '') => {
    e?.stopPropagation();
    setDecisions((p: any) => ({ ...p, [n]: { state, comment: comment || p[n]?.comment || '', date: new Date().toISOString() } }));
  };

  const modelData = useMemo(() => {
    return mappedData.map(d => {
      const dec = decisions[d.n] || { state: 'Sin revisar', comment: '', date: '' };
      return { ...d, estado_aprob: dec.state, comment: dec.comment, date: dec.date };
    });
  }, [decisions, mappedData]);

  const [search, setSearch] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [viewMode, setViewMode] = useState<'main' | 'earlyWins' | 'priorizados'>('main');
  const [openMacros, setOpenMacros] = useState<Set<string>>(new Set(macroGroups.map(g => g.macro)));
  const [sel, setSel] = useState<Record<string, Set<string>>>(() => {
    const s: Record<string, Set<string>> = {};
    FILTERS.forEach(f => s[f.key] = new Set());
    return s;
  });
  
  const [sortK, setSortK] = useState('presu');
  const [sortDir, setSortDir] = useState(-1);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [modalItem, setModalItem] = useState<any | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark', isDark);
  }, [isDark]);

  // Charts refs
  const chDimRef = useRef<HTMLCanvasElement>(null);
  const chScatterRef = useRef<HTMLCanvasElement>(null);

  const chartsRef = useRef<Record<string, ChartJS>>({});

  const toggle = (k: string, v: string) => {
    setSel(prev => {
      const copy = { ...prev, [k]: new Set(prev[k]) };
      if (copy[k].has(v)) copy[k].delete(v);
      else copy[k].add(v);
      return copy;
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modelData.filter(d => {
      if (q && !((d.nombre || '').toLowerCase().includes(q) || (d.descripcion || '').toLowerCase().includes(q))) return false;
      return FILTERS.every(f => {
        const s = sel[f.key];
        return s.size === 0 || s.has((d as any)[f.key]);
      });
    });
  }, [search, sel, modelData]);

  const rows = useMemo(() => {
    const r = [...filtered];
    r.sort((a, b) => {
      let x = (a as any)[sortK], y = (b as any)[sortK];
      if (typeof x === 'string' && typeof y === 'string') return sortDir * x.localeCompare(y, 'es');
      return sortDir * ((x || 0) - (y || 0));
    });
    return r;
  }, [filtered, sortK, sortDir]);

  useEffect(() => {
    const chartCardBg = isDark ? '#0d1a3e' : '#ffffff';
    const gridColor = isDark ? '#2b4482' : '#e2e8f0';

    ChartJS.defaults.color = isDark ? '#c3d2e6' : '#64748b';
    ChartJS.defaults.plugins.tooltip.backgroundColor = isDark ? 'rgba(6, 14, 36, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    ChartJS.defaults.plugins.tooltip.titleColor = isDark ? '#FFC500' : '#0f172a';
    ChartJS.defaults.plugins.tooltip.bodyColor = isDark ? '#ffffff' : '#334155';
    ChartJS.defaults.plugins.tooltip.borderColor = gridColor;

    const mk = (id: string, ref: any, cfg: any) => {
      if (!ref.current) return;
      if (chartsRef.current[id]) chartsRef.current[id].destroy();
      cfg.options = cfg.options || {};
      cfg.options.maintainAspectRatio = false;
      cfg.options.responsive = true;
      chartsRef.current[id] = new ChartJS(ref.current, cfg);
    };

    const isMobile = windowWidth <= 760;
    const legendPos = isMobile ? 'bottom' : 'right';

    let g = grp(rows, 'dimension');
    let L = Object.keys(g).sort((a, b) => g[b] - g[a]);
    mk('chDim', chDimRef, {
      type: 'doughnut',
      data: { labels: L.map(shortDim), datasets: [{ data: L.map(l => g[l]), backgroundColor: L.map(dimColor), borderColor: chartCardBg, borderWidth: 2 }] },
      options: { plugins: { legend: { position: legendPos, labels: { boxWidth: 10, font: { size: 9 } } }, tooltip: { callbacks: { label: (c: any) => c.label + ': ' + c.raw + ' proy.' } } }, onClick: (_e: any, el: any) => { if (el.length) toggle('dimension', L[el[0].index]); } }
    });

    const pts = rows.map(d => ({ x: d.pob || 0, y: d.presu || 0, r: Math.max(4, (d.puntaje || 0) / 8), d }));
    const scatterPlugin = {
      id: 'scatterMedians',
      afterDatasetsDraw(chart: any) {
        const { ctx, chartArea: { top, bottom, left, right }, scales: { x, y } } = chart;
        const dset = chart.config.data.datasets[0].data;
        if (!dset || !dset.length) return;
        const xs = dset.map((p: any) => p.x).sort((a:number, b:number) => a - b);
        const ys = dset.map((p: any) => p.y).sort((a:number, b:number) => a - b);
        const mx = xs[Math.floor(xs.length / 2)];
        const my = ys[Math.floor(ys.length / 2)];
        const cx = x.getPixelForValue(mx);
        const cy = y.getPixelForValue(my);

        ctx.save();
        ctx.strokeStyle = '#FFC50066';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        
        if (cx >= left && cx <= right) { ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bottom); ctx.stroke(); }
        if (cy >= top && cy <= bottom) { ctx.beginPath(); ctx.moveTo(left, cy); ctx.lineTo(right, cy); ctx.stroke(); }
        
        ctx.font = "italic 9px Montserrat";
        ctx.fillStyle = isDark ? '#9fb2d488' : '#64748b88';
        ctx.textAlign = 'right';
        ctx.fillText('Ganancias rápidas', right - 5, bottom - 5);
        ctx.textAlign = 'left';
        ctx.fillText('Alto costo / Bajo impacto', left + 5, top + 10);
        ctx.restore();
      }
    };

    mk('chScatter', chScatterRef, {
      type: 'bubble',
      plugins: [scatterPlugin],
      data: { datasets: [{ data: pts, backgroundColor: pts.map(p => dimColor(p.d.dimension) + 'cc'), borderColor: chartCardBg, borderWidth: .5 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c: any) => { const d = c.raw.d; return [d.nombre.slice(0, 46), 'Pob: ' + fmtNum(d.pob) + ' · ' + fmtCOP(d.presu) + ' · Pje ' + Math.round(d.puntaje || 0)]; } } } }, scales: { x: { title: { display: true, text: 'Pob.', color: '#9fb2d4', font: { size: 9 } }, grid: { color: gridColor }, ticks: { callback: (v: any) => v >= 1000 ? (v / 1000) + 'k' : v, maxTicksLimit: isMobile ? 4 : 8 } }, y: { title: { display: true, text: 'Presup.', color: '#9fb2d4', font: { size: 9 } }, grid: { color: gridColor }, ticks: { callback: (v: any) => fmtCOP(v), maxTicksLimit: isMobile ? 4 : 8 }, border: { display: false } } }, onClick: (_e: any, el: any) => { if (el.length) setModalItem(pts[el[0].index].d); } }
    });

  }, [rows, isDark, windowWidth]);

  const maxPob = Math.max(...rows.map(d => d.pob || 0), 0);
  const totalPresu = rows.reduce((a, d) => a + (d.presu || 0), 0);
  const p50 = pctile(rows.map(d => d.presu || 0), 0.5);
  const prioCount = rows.filter(d => (+d.factor || 0) >= 0.75).length;
  const prioPct = rows.length ? Math.round(prioCount / rows.length * 100) : 0;
  const avgScore = rows.length ? Math.round(rows.reduce((a, d) => a + (d.puntaje || 0), 0) / rows.length) : 0;
  const totalPob = rows.reduce((a, d) => a + (d.pob || 0), 0);
  const costPerCapita = totalPob > 0 ? Math.round(totalPresu / totalPob) : 0;

  const exportCSV = () => {
    const cols = [
      ['nombre', 'Nombre'],
      ['dimension', 'Dimensión ADE'], ['dnp_sector', 'Sector DNP'], ['pob', 'Población'],
      ['presu', 'Presupuesto'], ['estado_form', 'Estado'], ['puntaje', 'Puntaje']
    ];
    let csv = '\uFEFF' + cols.map(c => c[1]).join(',') + '\n';
    rows.forEach(d => {
      csv += cols.map(c => {
        let v = (d as any)[c[0]];
        v = v == null ? '' : String(v).replace(/"/g, '""');
        return /[",\n]/.test(v) ? `"${v}"` : v;
      }).join(',') + '\n';
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'decision_presidente.csv';
    a.click();
  };

  return (
    <div onClick={() => setOpenKey(null)}>
      <div className="topbar">
        <div className="brand">
          <div style={{ background: '#ffffff', borderRadius: '12px', padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '22px', boxShadow: '0 2px 8px rgba(0,0,0,0.12)' }}>
            <img src="https://i.ibb.co/N2V7N8Sj/camacol-actualizado-logo-png-seeklogo-377661.png" alt="CAMACOL" style={{ height: '44px', width: 'auto', objectFit: 'contain' }} />
            <img src="https://i.ibb.co/PvcqLLvQ/Copia-de-Logo-Ca-mara-para-el-Magdalena-Horizontal.png" alt="Cámara de Comercio de Santa Marta" style={{ height: '30px', width: 'auto', objectFit: 'contain' }} />
            <img src="https://i.ibb.co/jks79vz4/Logo-Positivo-1.png" alt="ProSantaMarta" style={{ height: '44px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div className="nm" style={{ borderLeft: '2px solid var(--line)', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div className="s" style={{ color: 'var(--gold)', fontWeight: 700, fontSize: '10px', textTransform: 'uppercase' }}>Comité Intergremial del Magdalena</div>
            <div className="s" style={{ color: 'var(--mut)', fontSize: '11px' }}>Corte a 31 marzo 2026</div>
          </div>
        </div>
        <div className="hint" style={{ lineHeight: '1.4', opacity: 0.9, letterSpacing: '0.4px', textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <div>
            <strong>Tablero de Inversión 2026</strong> · Magdalena<br />
            <span style={{ color: 'var(--gold)', fontWeight: 'bold' }}>Sistema de Decisión Estratégica</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => { setShowHelp(false); setViewMode(viewMode === 'priorizados' ? 'main' : 'priorizados'); }} style={{ background: viewMode === 'priorizados' ? 'var(--gold)' : 'var(--blue)', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              {viewMode === 'priorizados' ? 'Volver al Dashboard' : '⭐ Proyectos Priorizados'}
            </button>
            <button onClick={() => setShowHelp(!showHelp)} style={{ background: 'var(--gold)', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
              {showHelp ? 'Volver al Dashboard' : '📖 Instrucciones de Uso'}
            </button>
          </div>
          <div
            onClick={(e) => { e.stopPropagation(); if (syncStatus !== 'loading') refreshSync(); }}
            title={errorMsg ? `Sin conexión a la hoja: ${errorMsg}. Mostrando datos locales.` : 'Clic para sincronizar ahora'}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10.5px', color: 'var(--mut)', cursor: syncStatus === 'loading' ? 'default' : 'pointer', userSelect: 'none' }}
          >
            <span style={{
              width: '7px', height: '7px', borderRadius: '50%', display: 'inline-block',
              background: syncStatus === 'live' ? '#10b981' : syncStatus === 'error' ? '#ef4444' : syncStatus === 'loading' ? '#f59e0b' : '#94a3b8',
            }}></span>
            {syncStatus === 'loading' && 'Sincronizando…'}
            {syncStatus === 'live' && `Google Sheets · actualizado ${fmtAgo(lastSync)}`}
            {syncStatus === 'error' && 'Sin conexión · datos locales ⟳'}
            {syncStatus === 'local' && 'Datos locales del código'}
          </div>
        </div>
      </div>
      <div className="flagline"></div>

      {showHelp ? (
        <div className="wrap" style={{ paddingTop: '24px' }}>
          <div style={{ background: 'var(--card)', padding: '32px', borderRadius: '12px', border: '1px solid var(--line)', color: 'var(--txt)', maxWidth: '800px', margin: '0 auto', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <h2 style={{ fontFamily: 'Anton', fontSize: '32px', color: 'var(--gold)', letterSpacing: '1px', margin: '0 0 24px 0', textAlign: 'center' }}>Instrucciones de Uso del Tablero</h2>
            
            <div style={{ display: 'grid', gap: '28px', lineHeight: 1.6, fontSize: '15.5px', color: 'var(--txt)' }}>
              <div>
                <h3 style={{ margin: '0 0 10px 0', color: 'var(--title-txt)', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{ color: 'var(--gold)' }}>1.</span> Filtros y Búsqueda</h3>
                <p style={{ margin: 0, opacity: 0.9 }}>Utilice la barra superior para buscar un proyecto específico o filtrar por Dimensión ADE, Sector DNP o Municipio. El botón <strong>"Mostrar Filtros"</strong> despliega múltiples opciones de segmentación. Las tarjetas y gráficas reaccionarán de inmediato para reflejar los resultados.</p>
              </div>

              <div>
                <h3 style={{ margin: '0 0 10px 0', color: 'var(--title-txt)', fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{ color: 'var(--gold)' }}>2.</span> Exportación de Resultados</h3>
                <p style={{ margin: 0, opacity: 0.9 }}>Una vez completado el análisis, haga clic en el botón superior derecho <strong>"EXPORTAR .CSV"</strong>, ubicado junto a la lista de proyectos. Esto descargará todos los proyectos actualmente filtrados en un documento listo para servir como anexo o base de trabajo.</p>
              </div>
            </div>
            
            <div style={{ textAlign: 'center', marginTop: '36px' }}>
              <button onClick={() => setShowHelp(false)} style={{ background: 'var(--gold)', color: '#fff', border: 'none', padding: '12px 24px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', textTransform: 'uppercase', cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.15)', transition: 'background 0.2s' }}>
                Entendido, regresar al Dashboard
              </button>
            </div>
          </div>
        </div>
      ) : viewMode === 'priorizados' ? (
        <div className="wrap" style={{ paddingTop: '24px', paddingBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <button onClick={() => setViewMode('main')} style={{ background: 'var(--card)', color: 'var(--txt)', border: '1px solid var(--line)', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>← Volver al Dashboard</button>
            <h1 style={{ margin: 0, fontSize: '24px', color: 'var(--gold)' }}>⭐ Proyectos Priorizados</h1>
          </div>
          <p style={{ color: 'var(--mut)', marginBottom: '20px', fontSize: '15px' }}>
            {macroGroups.reduce((a, g) => a + g.items.length, 0)} proyectos priorizados, agrupados por macroproyecto (Top 12). Inversión total priorizada: <strong style={{ color: 'var(--gold)' }}>{fmtCOP(macroGroups.reduce((a, g) => a + g.presu, 0))}</strong>.
          </p>
          <div style={{ display: 'grid', gap: '16px' }}>
            {macroGroups.map(g => {
              const open = openMacros.has(g.macro);
              return (
                <div key={g.macro} style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: '12px', overflow: 'hidden' }}>
                  <div onClick={() => setOpenMacros(prev => { const s = new Set(prev); s.has(g.macro) ? s.delete(g.macro) : s.add(g.macro); return s; })}
                    style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 20px', cursor: 'pointer', borderLeft: '6px solid var(--gold)', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '18px', color: 'var(--gold)', fontWeight: 800 }}>{open ? '▾' : '▸'}</span>
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ fontSize: '11px', color: 'var(--mut)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Macroproyecto {g.macroNo}{g.pilarMacro ? ' · ' + g.pilarMacro : ''}</div>
                      <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--txt)' }}>{g.macro}</div>
                      {g.cobertura && <div style={{ fontSize: '12px', color: 'var(--mut)', marginTop: '2px' }}>Cobertura: {g.cobertura}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', color: 'var(--mut)', textTransform: 'uppercase' }}>{g.items.length} proyectos</div>
                      <div style={{ fontSize: '17px', fontWeight: 800, color: 'var(--blue-l)' }}>{fmtCOP(g.presu)}</div>
                    </div>
                  </div>
                  {open && (
                    <div style={{ borderTop: '1px solid var(--line)' }}>
                      {g.items.map((p, i) => (
                        <div key={i} style={{ padding: '12px 20px 12px 40px', borderBottom: i < g.items.length - 1 ? '1px solid var(--line)' : 'none', display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                          <div style={{ minWidth: '34px', fontWeight: 800, color: 'var(--gold)', fontSize: '14px' }}>#{p.rank}</div>
                          <div style={{ flex: 1, minWidth: '260px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--txt)', lineHeight: 1.35 }}>{p.nombre}</div>
                            <div style={{ fontSize: '12px', color: 'var(--mut)', marginTop: '3px' }}>{p.pilar} · {p.sector} · {p.municipio} · {p.estado}</div>
                            {p.incidencia && <div style={{ fontSize: '12px', color: 'var(--mut)', marginTop: '3px', fontStyle: 'italic' }}>Incidencia: {p.incidencia}</div>}
                            <div style={{ fontSize: '11px', color: 'var(--mut)', marginTop: '3px', opacity: 0.85 }}>{p.entidad}</div>
                          </div>
                          <div style={{ textAlign: 'right', minWidth: '110px' }}>
                            <div style={{ fontSize: '10px', color: 'var(--mut)', textTransform: 'uppercase' }}>Inversión</div>
                            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--blue-l)' }}>{p.presu ? fmtCOP(p.presu) : 'Por definir'}</div>
                          </div>
                        </div>
                      ))}
                      {g.obs && <div style={{ padding: '10px 20px 14px 40px', fontSize: '12px', color: 'var(--mut)', fontStyle: 'italic' }}>{g.obs}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'earlyWins' ? (
        <div className="wrap" style={{ paddingTop: '24px', paddingBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <button onClick={() => setViewMode('main')} style={{ background: 'var(--card)', color: 'var(--txt)', border: '1px solid var(--line)', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>← Volver al Dashboard</button>
            <h1 style={{ margin: 0, fontSize: '24px', color: 'var(--gold)' }}>Victorias Tempranas Recomendadas</h1>
          </div>
          <p style={{ color: 'var(--mut)', marginBottom: '24px', fontSize: '15px' }}>Estos proyectos presentan un alto nivel de madurez, fuerte impacto poblacional y viabilidad financiera dentro del corto plazo.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            {rows.filter(d => (+d.factor || 0) >= 0.75).sort((a, b) => (b.puntaje || 0) - (a.puntaje || 0)).map(d => (
              <div key={d.n} onClick={() => setModalItem(d)} style={{ background: 'var(--card)', padding: '20px', borderRadius: '12px', border: '1px solid var(--gold)', borderTop: '6px solid var(--gold)', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⚡ Oportunidad de Impulso</div>
                <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--txt)', lineHeight: 1.4 }}>{d.nombre}</h3>
                <div style={{ fontSize: '12px', color: 'var(--mut)', opacity: 0.9 }}>{d.dimension} · {d.dnp_sector}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--line)' }}>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--mut)', textTransform: 'uppercase' }}>Población</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#dc2626' }}>{fmtNum(d.pob)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--mut)', textTransform: 'uppercase' }}>Presupuesto</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--blue-l)' }}>{fmtCOP(d.presu)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {rows.filter(d => (+d.factor || 0) >= 0.75).length === 0 && (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--mut)', background: 'var(--card)', borderRadius: '12px', border: '1px dashed var(--line)' }}>No hay victorias tempranas en la selección actual.</div>
          )}
        </div>
      ) : (
        <>
      <div className="titlewrap">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <h1>Banco de Proyectos Estratégicos del <span className="g">Magdalena</span> <span className="b">2026</span></h1>
          <button 
            className="fbar-toggle" 
            style={{ marginBottom: 0 }}
            onClick={(e) => { e.stopPropagation(); setIsFilterOpen(!isFilterOpen); }}
          >
            {isFilterOpen ? 'Ocultar Filtros' : 'Mostrar Filtros'}
          </button>
        </div>
        <div className="sub">{mappedData.length} proyectos priorizables, alineados con el programa de gobierno. Filtre arriba y use las gráficas para decidir.</div>
      </div>

      {openKey && <div className="f-backdrop" onClick={() => setOpenKey(null)}></div>}

      <div className="wrap" style={{ paddingTop: '12px' }}>
        <div className={`fbar-wrapper ${isFilterOpen ? 'open' : 'closed'}`}>
          <div className="fbar">
            <span className="ftitle">Filtros</span>
            <input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Buscar proyecto o descripción…" />
            
            {FILTERS.map(f => {
              const pool = mappedData.filter(d => {
                  return FILTERS.every(of => {
                    if (of.key === f.key) return true;
                    return sel[of.key].size === 0 || sel[of.key].has((d as any)[of.key]);
                  });
                });
                const counts: Record<string, number> = {};
                pool.forEach(d => { const v = (d as any)[f.key] || '(vacío)'; counts[v] = (counts[v] || 0) + 1; });
                const opts = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'es'));
                const ns = sel[f.key].size;
                
                return (
                  <div key={f.key} className="fdrop">
                    <button className={`fbtn ${openKey === f.key || ns > 0 ? 'active' : ''}`} onClick={(e) => { e.stopPropagation(); setOpenKey(openKey === f.key ? null : f.key); }}>
                      {f.label} {ns > 0 && <span className="cnt">{ns}</span>} <span className="car">▾</span>
                    </button>
                    <div className={`fpanel ${openKey === f.key ? 'open' : ''}`} onClick={e => e.stopPropagation()}>
                      {opts.map(o => {
                        const isSel = sel[f.key].has(o);
                        return (
                          <label key={o} className={`opt ${isSel ? 'sel' : ''}`}>
                            <input type="checkbox" checked={isSel} onChange={() => toggle(f.key, o)} />
                            <span>{o}</span>
                            <span className="c">{counts[o]}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            
            <button className="clearbtn" onClick={() => {
              setSel(() => { const s: Record<string, Set<string>> = {}; FILTERS.forEach(f => s[f.key] = new Set()); return s; });
              setSearch('');
              setOpenKey(null);
            }}>✕ Limpiar</button>
          </div>
        </div>

        <div className="chips">
          {FILTERS.map(f => Array.from(sel[f.key]).map(v => (
            <div key={f.key + '-' + String(v)} className="chip">
              <b>{f.label}:</b> {String(v)} <span className="xx" onClick={() => toggle(f.key, String(v))}>✕</span>
            </div>
          )))}
        </div>

        <div style={{ background: 'var(--card)', borderRadius: '14px', border: '1px solid var(--line)', marginBottom: '24px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ background: 'var(--bg-sec)', padding: '16px 20px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderRadius: '13px 13px 0 0' }}>
            <div>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '15px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px' }}>📊</span> Resumen Ejecutivo
              </h2>
              <div style={{ fontSize: '13.5px', color: 'var(--txt)', opacity: 0.9 }}>
                Visualizando <strong>{rows.length} proyectos</strong> por un valor total de <strong>{fmtFull(totalPresu)}</strong>.
              </div>
            </div>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', divideX: '1px solid var(--line)', divideY: '1px solid var(--line)' }}>
            <div className="info-tip" style={{ padding: '20px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--mut)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '8px', letterSpacing: '0.5px' }}>Presupuesto Requerido</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--gold)', lineHeight: 1 }}>{fmtCOP(totalPresu)}</div>
              <div className="tip-text">Suma total del presupuesto requerido para todos los proyectos visibles en el filtro actual.</div>
            </div>
            <div className="info-tip" style={{ padding: '20px', background: 'rgba(220, 38, 38, 0.03)' }}>
              <div style={{ fontSize: '11.5px', color: '#dc2626', textTransform: 'uppercase', fontWeight: 600, marginBottom: '8px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '14px' }}>👥</span> Población Impactada Total
              </div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#dc2626', lineHeight: 1 }}>{fmtNum(totalPob)}</div>
              <div style={{ fontSize: '11px', color: 'var(--mut)', marginTop: '6px' }}>Suma de beneficiarios en filtro</div>
              <div className="tip-text">Suma de todos los beneficiarios de los proyectos visibles actualmente.</div>
            </div>
            <div className="info-tip" style={{ padding: '20px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--mut)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '8px', letterSpacing: '0.5px' }}>Inversión / Beneficiario</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--blue-l)', lineHeight: 1 }}>{fmtCOP(costPerCapita)}</div>
              <div style={{ fontSize: '11px', color: 'var(--mut)', marginTop: '6px' }}>Costo prom. por persona impactada</div>
              <div className="tip-text">Indicador de eficiencia del gasto: Presupuesto total dividido entre el total de población impactada.</div>
            </div>
            <div className="info-tip" style={{ padding: '20px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--mut)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '8px', letterSpacing: '0.5px' }}>Costo Promedio</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--txt)', lineHeight: 1 }}>{fmtCOP(rows.length ? Math.round(totalPresu / rows.length) : 0)}</div>
              <div style={{ fontSize: '11px', color: 'var(--mut)', marginTop: '6px' }}>Por proyecto</div>
              <div className="tip-text">Costo medio por proyecto, para dimensionar la escala financiera típica en esta selección.</div>
            </div>
          </div>
        </div>


        <div className="secttl">Análisis para la decisión</div>
        <div className="charts">
          <div className="chartcard"><h3>¿En qué Pilares Estratégicos se concentra la inversión?</h3><div className="cs">Clic para filtrar Dimensión ADE</div><div className="cbox"><canvas ref={chDimRef}></canvas></div></div>
          <div className="chartcard"><h3>¿Qué proyectos generan mayor impacto poblacional con menor costo?</h3><div className="cs">Tamaño = puntaje. Abajo-derecha = ganancias rápidas</div><div className="cbox"><canvas ref={chScatterRef}></canvas></div></div>
        </div>

        <section className="main">
          <div className="tabhead">
            <h2>Proyectos</h2>
            <div className="right">
              <span className="hint"><span>{rows.length}</span> visibles · clic para detalle</span>
              <button className="expbtn" onClick={exportCSV}>⬇ Exportar CSV</button>
            </div>
          </div>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th onClick={() => { if (sortK === 'nombre') setSortDir(d => d * -1); else { setSortK('nombre'); setSortDir(1); } }}>Nombre del proyecto</th>
                  <th onClick={() => { if (sortK === 'dimension') setSortDir(d => d * -1); else { setSortK('dimension'); setSortDir(1); } }}>Dimensión ADE</th>
                  <th className="num" onClick={() => { if (sortK === 'pob') setSortDir(d => d * -1); else { setSortK('pob'); setSortDir(-1); } }}>Población</th>
                  <th className="num" onClick={() => { if (sortK === 'presu') setSortDir(d => d * -1); else { setSortK('presu'); setSortDir(-1); } }}>Presupuesto</th>
                  <th className="num" onClick={() => { if (sortK === 'puntaje') setSortDir(d => d * -1); else { setSortK('puntaje'); setSortDir(-1); } }}>Puntaje</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={5} className="empty">No hay proyectos para los filtros seleccionados.</td></tr>}
                {rows.map((d, i) => (
                  <tr key={i} onClick={() => setModalItem(d)}>
                    <td className="nombre">{d.nombre}</td>
                    <td><span className="tag" style={{ background: dimColor(d.dimension) + '22', color: dimColor(d.dimension) }}>{shortDim(d.dimension)}</span></td>
                    <td className="num">{fmtNum(d.pob)}</td>
                    <td className="num">{fmtCOP(d.presu)}</td>
                    <td className="num">{Math.round(d.puntaje || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className={`ovl ${modalItem ? 'on' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) setModalItem(null); }}>
        {modalItem && (
          <div className="modal">
            <div className="mhead">
              <button className="x-btn" onClick={() => setModalItem(null)}>&times;</button>
              <div className="t">Proyecto N° {modalItem.n} · {modalItem.dimension}</div>
              <h3>{modalItem.nombre}</h3>
            </div>
            <div className="mbody">
              <div className="mkpis">
                <div className="mk"><div className="l">Población</div><div className="v" style={{ color: '#dc2626' }}>{fmtNum(modalItem.pob)}</div></div>
                <div className="mk"><div className="l">Presupuesto</div><div className="v" style={{ color: '#0C6E9E' }}>{fmtFull(modalItem.presu)}</div></div>
                <div className="mk"><div className="l">Puntaje DNP</div><div className="v" style={{ color: '#2563eb' }}>{modalItem.puntaje ? Math.round(modalItem.puntaje) : '—'}</div></div>
              </div>
              <div className="modal-row"><div className="k">Descripción</div></div>
              <div className="desc">{modalItem.descripcion || 'Sin descripción.'}</div>
              <div style={{ marginTop: '10px' }}>
                {[
                  ['Proponente 1', modalItem.proponente],
                  ['Dependencia', modalItem.dependencia],
                  ['Lugar de ejecución', modalItem.lugar],
                  ['Vereda / Corregimiento', modalItem.vereda],
                  ['Sector DNP', modalItem.dnp_sector],
                  ['Programa DNP', modalItem.dnp_programa],
                  ['Producto DNP', modalItem.dnp_producto],
                  ['Indicador', modalItem.indicador],
                  ['Objetivo Candidato (ADE)', modalItem.objetivo],
                  ['Estado de formulación', modalItem.estado_form],
                  ['Estado actual', modalItem.estado_actual],
                  ['Categoría de estado', modalItem.categoria_estado],
                  ['Prioridad base', modalItem.prioridad_base],
                  ['Prioridad ajustada', modalItem.prioridad_ajust],
                  ['En alianza con', modalItem.alianza]
                ].map((x, i) => x[1] && String(x[1]).trim() && String(x[1]) !== 'N/A' && (
                  <div className="modal-row" key={i}>
                    <div className="k">{x[0]}</div>
                    <div className="v">{x[1]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer & Separator */}
      <div style={{ width: '100%', height: '4px', background: 'linear-gradient(90deg, #14448C 0%, #29ABE2 100%)' }}></div>
      <footer style={{ background: 'var(--card)', padding: '32px 24px', textAlign: 'center', color: 'var(--mut)', fontSize: '13.5px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '40px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '16px', background: '#ffffff', padding: '16px 32px', borderRadius: '12px' }}>
            <img src="https://i.ibb.co/N2V7N8Sj/camacol-actualizado-logo-png-seeklogo-377661.png" alt="Camacol" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
            <img src="https://i.ibb.co/PvcqLLvQ/Copia-de-Logo-Ca-mara-para-el-Magdalena-Horizontal.png" alt="Cámara de Comercio" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
            <img src="https://i.ibb.co/jks79vz4/Logo-Positivo-1.png" alt="Invest" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <span>Tablero de Inversión 2026 • Sistema de Decisión Estratégica</span>
          <span style={{ fontSize: '12px', marginTop: '4px', opacity: 0.7 }}>Confidencial — Uso de Gobierno</span>
        </div>
      </footer>
      </>
      )}
    </div>
  );
}
