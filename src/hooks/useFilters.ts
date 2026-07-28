import { useMemo, useState } from 'react';
import { ProjectData } from '../types';
import { data } from '../data';

export type FiltersState = {
  search: string;
  [key: string]: Set<string> | string;
};

export const filterKeys = [
  { key: 'Proponente 1', label: 'Proponente 1' },
  { key: 'Lugar de ejecución', label: 'Lugar de ejecución' },
  { key: 'Estado de Formulación', label: 'Estado de Formulación' },
  { key: 'Nivel de prioridad base', label: 'Nivel de prioridad base' },
  { key: 'DNP Nom Sector', label: 'DNP Nom Sector' },
  { key: 'Dimensión Candidato (ADE)', label: 'Dimensión Candidato (ADE)' },
] as const;

export function useFilters() {
  const [filters, setFilters] = useState<FiltersState>(() => {
    const init: FiltersState = { search: '' };
    filterKeys.forEach(f => {
      init[f.key] = new Set<string>();
    });
    return init;
  });

  const toggleFilter = (key: string, value: string) => {
    setFilters(prev => {
      const next = { ...prev };
      const currentSet = next[key] as Set<string>;
      const newSet = new Set(currentSet);
      if (newSet.has(value)) {
        newSet.delete(value);
      } else {
        newSet.add(value);
      }
      next[key] = newSet;
      return next;
    });
  };

  const setSearch = (query: string) => {
    setFilters(prev => ({ ...prev, search: query }));
  };

  const clearFilters = () => {
    const init: FiltersState = { search: '' };
    filterKeys.forEach(f => {
      init[f.key] = new Set<string>();
    });
    setFilters(init);
  };

  const filteredData = useMemo(() => {
    return data.filter(d => {
      // Basic text search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const info = (d['Nombre completo del proyecto'] + ' ' + d['Descripción']).toLowerCase();
        if (!info.includes(query)) return false;
      }
      
      // Multi-select combinations
      for (const { key } of filterKeys) {
        const set = filters[key] as Set<string>;
        if (set.size > 0 && !set.has(String(d[key as keyof ProjectData]))) {
          return false;
        }
      }

      return true;
    });
  }, [filters]);

  const toggleCrossFilter = (key: string, value: string) => {
    setFilters(prev => {
      const next = { ...prev };
      const currentSet = next[key] as Set<string>;
      const newSet = new Set(currentSet);
      
      // If the chart clicked only has one item and we click it, we might want to toggle it exactly 
      // or if we want single select from charts we can clear and set. Let's just toggle.
      if (newSet.has(value)) {
        newSet.delete(value);
      } else {
        newSet.add(value);
      }
      next[key] = newSet;
      return next;
    });
  };

  return { filters, filteredData, toggleFilter, clearFilters, setSearch, toggleCrossFilter };
}

