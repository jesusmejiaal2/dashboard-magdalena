import Papa from 'papaparse';
import { rawCsvPriorizados } from './rawCsvPriorizados';

const num = (v: any) => {
  if (v === null || v === undefined) return 0;
  const n = parseFloat(String(v).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export interface Priorizado {
  rank: number;
  nombre: string;
  pilar: string;
  sector: string;
  municipio: string;
  estado: string;
  presu: number;
  entidad: string;
  incidencia: string;
  macroNo: string;
  macro: string;
  pilarMacro: string;
  cobertura: string;
  obsMacro: string;
}

export interface MacroGroup {
  macro: string; macroNo: string; pilarMacro: string; cobertura: string; obs: string;
  items: Priorizado[]; presu: number;
}

/**
 * Convierte un texto CSV (con las columnas de "Ranking priorizado") en la
 * lista de proyectos priorizados y su agrupación por Macroproyecto Top 12.
 * Se usa tanto para el CSV embebido (fallback local) como para el CSV
 * obtenido en vivo desde Google Sheets.
 */
export const buildPriorizados = (csvText: string): { priorizados: Priorizado[]; macroGroups: MacroGroup[] } => {
  const parsed = Papa.parse<any>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
  }).data;

  const priorizados: Priorizado[] = parsed.map((d: any) => ({
    rank: parseInt(d['Ranking No.']) || 9999,
    nombre: d['Proyecto'] || '',
    pilar: d['Pilar de impacto'] || '—',
    sector: d['Sector DNP'] || '—',
    municipio: d['Municipio'] || '—',
    estado: d['Estado / fase'] || '—',
    presu: num(d['Presupuesto']),
    entidad: d['Entidad responsable'] || '—',
    incidencia: d['Incidencia / criterio de priorización'] || '',
    macroNo: String(d['No. macro Top 12'] ?? ''),
    macro: d['Macroproyecto Top 12'] || 'Sin macroproyecto',
    pilarMacro: d['Pilar macro'] || '',
    cobertura: d['Cobertura macro'] || '',
    obsMacro: d['Observación macro'] || '',
  }));

  const m: Record<string, MacroGroup> = {};
  priorizados.forEach(p => {
    const key = p.macro;
    if (!m[key]) m[key] = { macro: key, macroNo: p.macroNo, pilarMacro: p.pilarMacro, cobertura: p.cobertura, obs: p.obsMacro, items: [], presu: 0 };
    m[key].items.push(p); m[key].presu += p.presu;
  });
  const macroGroups = Object.values(m)
    .map(g => { g.items.sort((a, b) => a.rank - b.rank); return g; })
    .sort((a, b) => (parseInt(a.macroNo) || 99) - (parseInt(b.macroNo) || 99));

  return { priorizados, macroGroups };
};

const staticBuild = buildPriorizados(rawCsvPriorizados);
export const priorizados: Priorizado[] = staticBuild.priorizados;
export const macroGroups: MacroGroup[] = staticBuild.macroGroups;
