import React, { useMemo } from 'react';
import { ProjectData } from '../types';
import { Layers, MapPin, TrendingUp, DollarSign, AlertCircle, PieChart, BarChart2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface KPICardsProps {
  data: ProjectData[];
  activeCount?: number;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  show: { 
    opacity: 1, 
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 }
  }
};

export const KPICards: React.FC<KPICardsProps> = ({ data, activeCount = 0 }) => {
  const stats = useMemo(() => {
    let totalPob = 0;
    let totalBudget = 0;
    let priorizables = 0;
    const prioridades: Record<string, number> = { 'Muy Alta': 0, 'Alta': 0, 'Media': 0, 'Baja': 0, 'No definida': 0 };
    const lugares = new Set<string>();
    const dimensiones: Record<string, number> = {};

    data.forEach(p => {
      totalPob += p['Población impactada'] || 0;
      totalBudget += p['Presupuesto'] || 0;
      
      const prio = p['Nivel de prioridad ajustado'] || 'No definida';
      if (prio === 'Alta' || prio === 'Muy Alta') priorizables++;
      prioridades[prio] = (prioridades[prio] || 0) + 1;
      
      if (p['Lugar de ejecución']) lugares.add(p['Lugar de ejecución']);

      const dim = p['Dimensión Candidato (ADE)'] || 'Sin Dimensión';
      dimensiones[dim] = (dimensiones[dim] || 0) + (p['Presupuesto'] || 0);
    });

    const avg = data.length > 0 ? totalBudget / data.length : 0;
    const prioRate = data.length > 0 ? (priorizables / data.length) * 100 : 0;

    const topDimensions = Object.entries(dimensiones)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const prioDonut = [
      { name: 'Alta / Muy Alta', value: (prioridades['Alta']||0) + (prioridades['Muy Alta']||0), fill: '#28A745' },
      { name: 'Media', value: prioridades['Media']||0, fill: '#FFC107' },
      { name: 'Baja / Otras', value: (prioridades['Baja']||0) + (prioridades['No definida']||0), fill: '#DC3545' },
    ];

    return {
      totalPob, totalBudget, avg, prioRate, lugares: lugares.size, topDimensions, prioDonut
    };
  }, [data]);

  const formatCOP = (val: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);
  const formatCompact = (val: number) => {
    if (val >= 1_000_000_000_000) return '$' + (val / 1_000_000_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' B';
    if (val >= 1_000_000_000) return '$' + (val / 1_000_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' MM';
    if (val >= 1_000_000) return '$' + (val / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M';
    return formatCOP(val);
  };
  const formatNum = (val: number) => new Intl.NumberFormat('es-CO').format(val);

  return (
    <AnimatePresence mode="wait">
      <motion.div 
        key={`${data.length}-${stats.totalBudget}`}
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-6 md:gap-7 mb-2 md:mb-6"
      >
        {/* Top Row: Executive Summary Dashboard */}
        <motion.div variants={cardVariants} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 md:p-8 flex flex-col relative overflow-hidden group">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img src="https://i.ibb.co/XZ31jb6T/Gemini-Generated-Image-q1myoyq1myoyq1my-removebg-preview.png" alt="Background" className="w-full h-full object-cover opacity-15 dark:opacity-10 transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-white/95 via-white/85 to-white/40 dark:from-slate-900/95 dark:via-slate-900/85 dark:to-slate-900/40"></div>
          </div>

          <div className="flex flex-col gap-6 relative z-10 w-full">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
               <div>
                 <div className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">Resumen Ejecutivo</div>
                 <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
                   Tablero dinámico y consolidado de los proyectos seleccionados.
                 </div>
               </div>
               {activeCount > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-blue/10 text-brand-blue text-[11px] font-bold self-start">
                  <AlertCircle size={14}/> {activeCount} Filtros aplicados
                </div>
               )}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mt-2">
              <div className="col-span-2 bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800/80 flex flex-col justify-center">
                <div className="text-3xl md:text-4xl font-black font-mono text-brand-blue dark:text-brand-yellow leading-none tracking-tight">
                  {formatCompact(stats.totalBudget)} <span className="text-sm font-medium text-slate-500 uppercase tracking-widest ml-1">COP</span>
                </div>
                <div className="text-[10px] md:text-xs text-slate-500 uppercase tracking-widest font-bold mt-2">Presupuesto Referencial Estimado</div>
              </div>

              <div className="p-4 flex flex-col justify-center border-l-2 border-slate-100 dark:border-slate-800/50">
                <div className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white leading-none tracking-tight">
                  {formatNum(stats.totalPob)} <span className="text-xs font-medium text-slate-500 ml-1">hab</span>
                </div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2 leading-tight">Población Beneficiada</div>
              </div>

              <div className="p-4 flex flex-col justify-center border-l-2 border-slate-100 dark:border-slate-800/50">
                <div className="text-2xl md:text-3xl font-black font-mono text-slate-900 dark:text-white leading-none tracking-tight text-emerald-600 dark:text-emerald-400">
                  {stats.prioRate.toFixed(1)}%
                </div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2 leading-tight">Tasa de Priorización Alta</div>
              </div>
            </div>
            
            {/* Additional Dynamic Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
                    <Layers size={14} />
                 </div>
                 <div>
                    <div className="text-sm font-black font-mono text-slate-900 dark:text-white">{data.length}</div>
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Proyectos Evaluados</div>
                 </div>
              </div>
              <div className="flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
                    <MapPin size={14} />
                 </div>
                 <div>
                    <div className="text-sm font-black font-mono text-slate-900 dark:text-white">{stats.lugares}</div>
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Lugares de Ejecución</div>
                 </div>
              </div>
              <div className="col-span-2 md:col-span-1 flex items-center gap-3 mt-2 md:mt-0">
                 <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shrink-0">
                    <DollarSign size={14} />
                 </div>
                 <div>
                    <div className="text-sm font-black font-mono text-slate-900 dark:text-white" title={formatCOP(stats.avg)}>{formatCompact(stats.avg)}</div>
                    <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Presupuesto Promedio</div>
                 </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Gradient Cards (Top Dimensions) */}
        <motion.div variants={cardVariants} className="mt-2 md:mt-4">
          <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 px-1">Dimensiones de mayor inversión</div>
          <div className="flex overflow-x-auto pb-4 gap-4 snap-x snap-mandatory hide-scrollbar md:grid md:grid-cols-2 lg:grid-cols-4">
            {stats.topDimensions.map((dim, i) => {
              const gradients = [
                'from-[#1683B8] to-[#0E5D85]',
                'from-[#9575cd] to-[#5e35b1]',
                'from-[#4fc3f7] to-[#0288d1]',
                'from-[#ffb74d] to-[#ef6c00]'
              ];
              const grad = gradients[i % gradients.length];
              return (
                <div key={i} className={`bg-gradient-to-br ${grad} rounded-2xl p-5 md:p-6 text-white shadow-[0_6px_20px_rgba(38,44,74,0.08)] relative overflow-hidden shrink-0 w-[240px] snap-center md:w-auto hover:-translate-y-1 transition-transform duration-300 group flex flex-col justify-between min-h-[150px]`}>
                  
                  <div className="flex justify-between items-start gap-2 relative z-10">
                    <span className="text-[11px] font-bold tracking-widest uppercase opacity-95 line-clamp-2 leading-tight">{dim[0]}</span>
                    <span className="text-[9px] font-black px-2 py-1 rounded-full bg-white/20 whitespace-nowrap">TOP {i+1}</span>
                  </div>
                  
                  <div className="mt-8 relative z-10">
                    <div className="text-2xl md:text-3xl font-black font-mono leading-none tracking-tight">
                      {formatCompact(dim[1])}
                    </div>
                    <div className="text-[10px] opacity-80 uppercase tracking-widest mt-2 font-semibold">Presupuesto asignado</div>
                  </div>
                  
                  {/* Decorative background shape */}
                  <div className="absolute -right-4 -bottom-4 opacity-[0.15] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500 origin-bottom-right">
                    <PieChart size={120} strokeWidth={1.5} />
                  </div>
                </div>
              );
            })}
            {stats.topDimensions.length === 0 && (
              <div className="col-span-4 text-center py-8 text-slate-500 text-sm font-medium">
                No hay dimensiones disponibles con la selección actual.
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
