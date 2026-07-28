import Papa from 'papaparse';
import { ProjectData } from '../types';
import { rawCsv } from './rawCsv';

/**
 * Convierte un texto CSV (con las columnas del Banco de Proyectos) en un
 * arreglo tipado de ProjectData. Se usa tanto para el CSV embebido (fallback
 * local) como para el CSV obtenido en vivo desde Google Sheets.
 */
export const parseCsvText = (csvText: string): ProjectData[] => {
  const result = Papa.parse<ProjectData>(csvText.trim(), {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  });

  return result.data.map(item => ({
    ...item,
    "Presupuesto": item.Presupuesto || 0,
    "Población": item.Población || 0,
    "Puntaje": item.Puntaje || 0,
  }));
};

export const parseData = (): ProjectData[] => parseCsvText(rawCsv);

export const data = parseData();
