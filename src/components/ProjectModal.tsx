import React, { useEffect } from 'react';
import { ProjectData } from '../types';
import { X } from 'lucide-react';

interface ProjectModalProps {
  project: ProjectData | null;
  onClose: () => void;
}

const formatCOP = (num: number) => {
  return `$${(num || 0).toLocaleString('es-CO')}`;
};

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!project) return null;

  const rows = [
    { label: 'Proponente', value: project['Proponente 1'] },
    { label: 'Dependencia', value: project['Dependencia'] },
    { label: 'Lugar de ejecución', value: project['Lugar de ejecución'] },
    { label: 'Vereda / Corregimiento', value: project['Vereda/Corregimiento/Localidad'] },
    { label: 'Sector DNP', value: project['DNP Nom Sector'] },
    { label: 'Programa DNP', value: project['DNP Nom Programa'] },
    { label: 'Producto DNP', value: project['DNP Nom Producto'] },
    { label: 'Indicador de producto', value: project['Indicador de producto'] },
    { label: 'Dimensión Candidato (ADE)', value: project['Dimensión Candidato (ADE)'] },
    { label: 'Objetivo Candidato (ADE)', value: project['Objetivo Candidato (ADE)'] },
    { label: 'Estado de formulación', value: project['Estado de Formulación'] },
    { label: 'Estado actual', value: project['Estado actual a 31 de marzo'] },
    { label: 'Categoría de estado', value: project['Categoría estado actual'] },
    { label: 'Prioridad base', value: project['Nivel de prioridad base'] },
    { label: 'Prioridad ajustada', value: project['Nivel de prioridad ajustado'] },
    { label: 'En alianza con', value: project['En alianza con'] },
  ].filter(r => r.value && String(r.value).trim() !== '' && String(r.value) !== 'N/A');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm bg-slate-900/50 dark:bg-slate-950/80 transition-opacity">
      <div 
        className="absolute inset-0" 
        onClick={onClose}
      />
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-brand-blue/30 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl dark:shadow-brand-blue/10">
        
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
          <div className="text-[10px] font-bold text-brand-blue dark:text-brand-yellow uppercase tracking-widest mb-2">
            Proyecto N° {project['N°']} · {project['Dimensión Candidato (ADE)']}
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 pr-8 leading-tight">
            {project['Nombre completo del proyecto']}
          </h3>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar text-sm text-slate-600 dark:text-slate-300">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Población Impactada</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-200">{project['Población impactada']?.toLocaleString('es-CO')}</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Presupuesto</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-200">{formatCOP(project['Presupuesto'])}</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-4">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Puntaje Ajustado DNP</div>
              <div className="text-xl font-bold text-slate-900 dark:text-slate-200">{project['Puntaje ajustado c/DNP (0-100)'] ? Math.round(project['Puntaje ajustado c/DNP (0-100)']) : '—'}</div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-slate-800 dark:text-slate-200 font-semibold mb-3">Descripción</h4>
            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-4 text-[13px] leading-relaxed border border-slate-200 dark:border-slate-700/30 whitespace-pre-wrap text-slate-700 dark:text-slate-300">
              {project['Descripción'] || 'Sin descripción disponible.'}
            </div>
          </div>

          <div className="space-y-0.5">
            {rows.map((row, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row sm:items-start py-3 border-b border-slate-200 dark:border-slate-800/50 last:border-0">
                <span className="w-full sm:w-1/3 text-slate-500 font-semibold text-xs uppercase tracking-wider mt-0.5">{row.label}</span>
                <span className="w-full sm:w-2/3 text-slate-900 dark:text-slate-200 font-medium">{row.value}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
};
