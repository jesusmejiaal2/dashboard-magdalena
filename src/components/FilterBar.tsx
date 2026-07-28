import React, { useState, useRef, useEffect } from 'react';
import { FiltersState, filterKeys } from '../hooks/useFilters';
import { ProjectData } from '../types';
import { Search, ChevronDown, X, Filter, RefreshCw } from 'lucide-react';
import { data as allData } from '../data';
import { motion, AnimatePresence } from 'motion/react';

interface FilterBarProps {
  filters: FiltersState;
  filteredData: ProjectData[];
  onToggle: (key: string, value: string) => void;
  onSearch: (q: string) => void;
  onClear: () => void;
  activeCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({ filters, filteredData, onToggle, onSearch, onClear, activeCount }) => {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Don't close if we are in mobile modal mode
      if (isMobileModalOpen) return;
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobileModalOpen]);

  // Prevent background scroll when mobile modal is open
  useEffect(() => {
    if (isMobileModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileModalOpen]);

  return (
    <>
      {/* Mobile Input & Filter Trigger */}
      <div className="lg:hidden flex flex-col gap-3">
        <div className="relative w-full">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre de proyecto..." 
            value={filters.search}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-200 placeholder-slate-400 rounded-2xl pl-11 pr-10 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue shadow-sm min-h-[44px]"
          />
          {filters.search && (
            <button onClick={() => onSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
              <X size={16} />
            </button>
          )}
        </div>
        <button 
          onClick={() => setIsMobileModalOpen(true)} 
          className="w-full flex items-center justify-center gap-2 bg-white dark:bg-slate-800 border-2 border-brand-blue/10 dark:border-brand-blue/20 text-brand-blue dark:text-brand-yellow font-black px-4 py-3.5 rounded-2xl shadow-sm min-h-[44px] active:scale-[0.98] transition-transform"
        >
          <Filter size={18} />
          FILTRAR PROYECTOS ({filteredData.length})
          {activeCount > 0 && <span className="bg-brand-blue text-white text-[10px] px-2 py-0.5 rounded-full ml-1">{activeCount}</span>}
        </button>
      </div>

      {/* Desktop FilterBar / Mobile Fullscreen Modal */}
      <AnimatePresence>
        {(isMobileModalOpen || window.innerWidth >= 1024) && (
          <motion.div 
            initial={window.innerWidth < 1024 ? { opacity: 0, y: 50 } : false}
            animate={window.innerWidth < 1024 ? { opacity: 1, y: 0 } : false}
            exit={window.innerWidth < 1024 ? { opacity: 0, y: 50 } : false}
            transition={{ duration: 0.2 }}
            className={`
              ${isMobileModalOpen ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-brand-navy flex flex-col overflow-hidden' : 'hidden lg:flex glass-card rounded-2xl p-4 flex-wrap items-center gap-4 relative z-20'}
            `}
            ref={containerRef}
          >
            {/* Mobile Modal Header */}
            {isMobileModalOpen && (
              <div className="bg-white dark:bg-slate-800 p-4 shrink-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-700 shadow-sm relative z-20">
                <h3 className="font-black text-lg text-slate-800 dark:text-white uppercase tracking-tight flex items-center gap-2">
                  <Filter size={20} className="text-brand-blue" />
                  Filtros Avanzados
                </h3>
                <button 
                  onClick={() => setIsMobileModalOpen(false)}
                  className="p-3 -mr-2 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X size={20} />
                </button>
              </div>
            )}
            
            {/* Filter Dropdowns / Accordions */}
            <div className={`flex flex-col lg:flex-row flex-wrap gap-3 flex-1 ${isMobileModalOpen ? 'p-4 overflow-y-auto pb-32 custom-scrollbar' : ''}`}>
              {filterKeys.map(({ key, label }) => {
                const uniqueValues = Array.from(new Set(allData.map(d => String(d[key as keyof ProjectData]))));
                uniqueValues.sort();
                const activeSet = filters[key] as Set<string>;
                const isOpen = openDropdown === key;

                return (
                  <div key={key} className="relative flex-shrink-0 w-full lg:w-auto lg:flex-1 lg:min-w-[150px]">
                    <button 
                      onClick={() => setOpenDropdown(isOpen ? null : key)}
                      className={`flex items-center justify-between gap-2 w-full px-4 lg:py-2 border lg:rounded-full bg-white lg:bg-white/50 lg:backdrop-blur-sm lg:hover:bg-white dark:bg-slate-800 lg:dark:bg-slate-800/50 dark:hover:bg-slate-800 shadow-sm transition-all min-h-[44px] lg:min-h-0 ${isMobileModalOpen ? 'rounded-xl border-slate-200 dark:border-slate-700 py-4' : 'hover:border-brand-blue'} ${activeSet.size > 0 ? 'border-brand-blue/50 bg-brand-blue/5 text-brand-blue ring-1 ring-brand-blue/20' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                    >
                      <div className="flex flex-col items-start truncate overflow-hidden text-ellipsis whitespace-nowrap">
                        <span className={`text-[10px] uppercase tracking-widest ${activeSet.size > 0 ? 'text-brand-blue/80 font-bold' : 'text-slate-500 dark:text-slate-400 font-bold'}`}>{label}</span>
                        <span className="truncate max-w-[200px] lg:max-w-[120px] font-medium text-sm lg:text-xs mt-0.5">{activeSet.size === 0 ? 'Todas las opciones' : `${activeSet.size} seleccionados`}</span>
                      </div>
                      <ChevronDown size={18} className={`text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Filter Options List */}
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`
                            ${isMobileModalOpen ? 'w-full bg-white dark:bg-slate-800 border border-t-0 border-slate-200 dark:border-slate-700 rounded-b-xl -mt-2 pt-2 px-2 pb-2' : 'absolute top-full left-0 mt-3 w-64 max-h-72 glass-card rounded-2xl shadow-xl z-50 py-2 border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-xl'}
                            overflow-y-auto custom-scrollbar
                          `}
                        >
                          {uniqueValues.map(val => {
                            const isSelected = activeSet.has(val);
                            const count = filteredData.filter(d => String(d[key as keyof ProjectData]) === val).length;
                            
                            if (count === 0 && !isSelected) return null;

                            return (
                              <label key={val} className="flex items-center gap-3 cursor-pointer group px-3 py-2.5 lg:py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-sm lg:text-xs rounded-lg transition-colors min-h-[44px] lg:min-h-0">
                                <input 
                                  type="checkbox" 
                                  checked={isSelected}
                                  onChange={() => onToggle(key, val)}
                                  className="w-5 h-5 lg:w-4 lg:h-4 border-slate-300 text-brand-blue focus:ring-brand-blue dark:border-slate-600 rounded shrink-0"
                                />
                                <span className={`flex-1 line-clamp-2 leading-tight ${isSelected ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-600 dark:text-slate-300'}`}>
                                  {val || '(vacío)'}
                                </span>
                                <span className="text-[10px] lg:text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">{count}</span>
                              </label>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Desktop Search */}
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 hidden lg:block mx-1"></div>

            <div className="relative flex-shrink-0 w-full lg:w-64 hidden lg:block">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Buscar por proyecto..." 
                value={filters.search}
                onChange={(e) => onSearch(e.target.value)}
                className="w-full bg-white/80 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-brand-blue focus:ring-brand-blue dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-200 dark:placeholder-slate-500 rounded-xl pl-10 pr-10 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue/20 shadow-sm transition-all min-h-[44px]"
              />
              {filters.search && (
                <button onClick={() => onSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Mobile Modal Footer Actions */}
            {isMobileModalOpen && (
              <div className="fixed bottom-0 left-0 right-0 p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-20 flex gap-3">
                <button 
                  onClick={() => {
                    onClear();
                    // Keep modal open or close? Usually good to clear but stay to re-select
                  }}
                  disabled={activeCount === 0}
                  className="flex-1 flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold px-4 py-3.5 rounded-xl min-h-[44px] disabled:opacity-50"
                >
                  <RefreshCw size={18} /> Limpiar
                </button>
                <button 
                  onClick={() => setIsMobileModalOpen(false)}
                  className="flex-[2] items-center justify-center bg-brand-blue hover:bg-brand-blue-hover text-white font-black px-4 py-3.5 rounded-xl shadow-sm min-h-[44px] active:scale-[0.98] transition-transform"
                >
                  Aplicar Filtros ({filteredData.length})
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
