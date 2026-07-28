import React from 'react';
import { FiltersState, filterKeys } from '../hooks/useFilters';
import { ProjectData } from '../types';
import { Search, X } from 'lucide-react';
import { data as allData } from '../data';

interface SidebarProps {
  filters: FiltersState;
  filteredData: ProjectData[];
  onToggle: (key: string, value: string) => void;
  onSearch: (q: string) => void;
  onClear: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ filters, filteredData, onToggle, onSearch, onClear }) => {
  const activeCount = filterKeys.reduce((acc, { key }) => acc + (filters[key] as Set<string>).size, 0);

  return (
    <aside className="w-full lg:w-72 flex-shrink-0 flex flex-col gap-4">
      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-brand-blue text-xs font-bold uppercase tracking-wider flex items-center gap-2">
            Segmentadores
            {activeCount > 0 && <span className="bg-brand-blue/10 dark:bg-brand-blue/20 text-brand-blue px-1.5 py-0.5 rounded text-[10px]">{activeCount}</span>}
          </h2>
          <button 
            onClick={onClear}
            className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-300 px-2 py-1 rounded transition-colors"
          >
            Limpiar
          </button>
        </div>

        {activeCount > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {filterKeys.map(({ key }) => {
              const activeSet = filters[key] as Set<string>;
              return Array.from(activeSet).map(val => (
                <span key={`${key}-${val}`} className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 text-[10px] px-2 py-1 rounded border border-slate-200 dark:border-slate-600">
                  <span className="truncate max-w-[120px]">{val || '(vacío)'}</span>
                  <button onClick={() => onToggle(key, val)} className="hover:text-brand-blue"><X size={10} /></button>
                </span>
              ));
            })}
          </div>
        )}

        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input 
            type="text" 
            placeholder="Buscar proyectos..." 
            value={filters.search}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-brand-blue focus:ring-brand-blue dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200 dark:placeholder-slate-500 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1"
          />
          {filters.search && (
           <button onClick={() => onSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
          {filterKeys.map(({ key, label }) => {
            // Options based on full data
            const uniqueValues = Array.from(new Set(allData.map(d => String(d[key as keyof ProjectData]))));
            uniqueValues.sort();
            
            const activeSet = filters[key] as Set<string>;

            return (
              <div key={key} className="border-b border-slate-200 dark:border-slate-700/50 pb-3 last:border-0 last:pb-0">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">{label}</h3>
                  {activeSet.size > 0 && (
                    <span className="text-[10px] text-brand-yellow font-bold bg-brand-yellow/10 px-1.5 py-0.5 rounded">
                      {activeSet.size}
                    </span>
                  )}
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                  {uniqueValues.map(val => {
                    const isSelected = activeSet.has(val);
                    // Count how many in current filtered dataset have this option
                    const count = filteredData.filter(d => String(d[key as keyof ProjectData]) === val).length;
                    
                    if (count === 0 && !isSelected) return null; // Hide options with 0 unless selected

                    return (
                      <label key={val} className="flex items-start gap-2 cursor-pointer group p-1 -ml-1 rounded hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs">
                        <input 
                          type="checkbox" 
                          checked={isSelected}
                          onChange={() => onToggle(key, val)}
                          className="mt-0.5 rounded border-slate-300 bg-white text-brand-blue focus:ring-brand-blue dark:border-slate-600 dark:bg-slate-900 focus:ring-offset-white dark:focus:ring-offset-slate-900"
                        />
                        <span className={`flex-1 line-clamp-2 ${isSelected ? 'text-slate-900 dark:text-slate-100 font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                          {val || '(vacío)'}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-600 font-mono mt-0.5">{count}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
