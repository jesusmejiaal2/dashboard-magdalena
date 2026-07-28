import React, { useState } from 'react';
import { ProjectData } from '../types';
import { ArrowUpDown, Download } from 'lucide-react';
import Papa from 'papaparse';

interface ProjectTableProps {
  data: ProjectData[];
  onRowClick: (project: ProjectData) => void;
}

type SortConfig = {
  key: keyof ProjectData;
  direction: 'asc' | 'desc';
};

const formatCOP = (num: number) => {
  return `$${(num || 0).toLocaleString('es-CO')}`;
};

export const ProjectTable: React.FC<ProjectTableProps> = ({ data, onRowClick }) => {
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'Presupuesto', direction: 'desc' });

  const sortedData = [...data].sort((a, b) => {
    const aVal = a[sortConfig.key];
    const bVal = b[sortConfig.key];
    
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (key: keyof ProjectData) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const handleExport = () => {
    const csv = Papa.unparse(sortedData);
    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csv], { type: 'text/csv;charset=utf-8;' }); // BOM for proper UTF-8 in Excel
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'proyectos_filtrados.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="glass-card rounded-2xl flex flex-col overflow-hidden shadow-sm">
      <div className="flex justify-between items-center p-4 md:p-5 border-b border-slate-200/50 dark:border-slate-700/50">
        <div>
          <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider relative z-10">Proyectos</h2>
          <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 mt-1 relative z-10">Clic en una fila para ver el detalle · {data.length} visibles</p>
        </div>
        <button 
          onClick={handleExport}
          className="flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-hover text-white text-[11px] md:text-xs font-semibold px-3 md:px-4 py-2 md:py-2.5 rounded-xl transition-all shadow-sm relative z-10"
        >
          <Download size={14} /> 
          <span className="hidden sm:inline">Exportar CSV</span>
          <span className="sm:hidden">CSV</span>
        </button>
      </div>

      <div className="overflow-x-auto relative z-10">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-200/50 dark:border-slate-700/50 uppercase tracking-wider text-xs text-slate-600 dark:text-slate-400">
            <tr>
              <th 
                className="px-6 py-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-2/3"
                onClick={() => handleSort('Nombre completo del proyecto')}
              >
                <div className="flex items-center gap-2">
                  Nombre completo del proyecto <ArrowUpDown size={12} />
                </div>
              </th>
              <th 
                className="px-6 py-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-right"
                onClick={() => handleSort('Población impactada')}
              >
                <div className="flex items-center justify-end gap-2">
                  Población <ArrowUpDown size={12} />
                </div>
              </th>
              <th 
                className="px-6 py-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-right"
                onClick={() => handleSort('Presupuesto')}
              >
                <div className="flex items-center justify-end gap-2">
                  Presupuesto <ArrowUpDown size={12} />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700/50">
            {sortedData.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-slate-500">No hay proyectos que coincidan con los filtros.</td>
              </tr>
            ) : null}
            {sortedData.map((d, i) => (
              <tr 
                key={i} 
                onClick={() => onRowClick(d)}
                className="hover:bg-slate-50 dark:hover:bg-slate-700/40 cursor-pointer transition-colors"
              >
                <td className="px-6 py-4 whitespace-normal">
                  <div className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2">{d['Nombre completo del proyecto']}</div>
                  <div className="inline-block px-2 py-0.5 mt-2 bg-brand-blue/10 text-brand-blue dark:border-brand-blue/20 text-[10px] rounded-full font-semibold">
                    {d['Dimensión Candidato (ADE)']}
                  </div>
                </td>
                <td className="px-6 py-4 text-right font-mono text-slate-600 dark:text-slate-300">
                  {d['Población impactada']?.toLocaleString('es-CO')}
                </td>
                <td className="px-6 py-4 text-right font-mono text-slate-700 dark:text-slate-300 font-medium">
                  {formatCOP(d['Presupuesto'])}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
