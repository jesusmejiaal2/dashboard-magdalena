import React, { useMemo, useState } from 'react';
import { ProjectData } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'motion/react';

interface ChartsProps {
  data: ProjectData[];
  onCrossFilter: (key: string, value: string) => void;
}

const COLORS_LIGHT = ['#1683B8', '#9575cd', '#4fc3f7', '#ffb74d', '#81c784', '#e57373', '#ffd54f'];
const COLORS_DARK = ['#1683B8', '#9575cd', '#4fc3f7', '#ffb74d', '#81c784', '#e57373', '#ffd54f'];

const formatCOP = (num: number) => {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2).replace('.', ',')} B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1).replace('.', ',')} M`;
  return `$${num.toLocaleString('es-CO')}`;
};

export const Charts: React.FC<ChartsProps> = ({ data, onCrossFilter }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const COLORS = isDark ? COLORS_DARK : COLORS_LIGHT;
  const axisColor = isDark ? '#64748b' : '#94a3b8';
  const tooltipBg = isDark ? '#1e2130' : '#ffffff';
  // Use a transparent border by setting it to #e2e8f0 or similar, but better to avoid 'transparent' in standard string configs sometimes. Let's just use slate-800 for dark
  const tooltipBorder = isDark ? '#1e293b' : '#e2e8f0'; 
  const tooltipText = isDark ? '#ffffff' : '#1e293b';

  const [showAllDim, setShowAllDim] = useState(false);

  // 1. Presupuesto por Dimensión
  const dimensionData = useMemo(() => {
    const acc: Record<string, number> = {};
    data.forEach(d => {
      const dim = d['Dimensión Candidato (ADE)'] || 'Sin asignación';
      acc[dim] = (acc[dim] || 0) + (d.Presupuesto || 0);
    });
    return Object.entries(acc)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const displayDimData = showAllDim ? dimensionData : dimensionData.slice(0, 5);

  // 2. Proyectos por Sector DNP (Doughnut)
  const sectorData = useMemo(() => {
    const acc: Record<string, number> = {};
    data.forEach(d => {
      const sec = d['DNP Nom Sector'] || 'Multi-sector';
      acc[sec] = (acc[sec] || 0) + 1;
    });
    return Object.entries(acc)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 6); // top 6 to avoid clutter
  }, [data]);

  // 3. Priority by Dimension (Stacked Bar)
  const priorityData = useMemo(() => {
    const dimStats: Record<string, { subject: string, alta: number, media: number, baja: number, total: number }> = {};
    data.forEach(d => {
      const dim = d['Dimensión Candidato (ADE)'] || 'Otras';
      if (!dimStats[dim]) dimStats[dim] = { subject: dim.split(' ')[0], alta: 0, media: 0, baja: 0, total: 0 };
      
      const prio = d['Nivel de prioridad ajustado'] || '';
      if (prio === 'Alta' || prio === 'Muy Alta') dimStats[dim].alta += 1;
      else if (prio === 'Media') dimStats[dim].media += 1;
      else dimStats[dim].baja += 1; // Baja or others
      
      dimStats[dim].total += 1;
    });
    
    return Object.values(dimStats)
      .sort((a,b) => b.total - a.total)
      .slice(0, 6);
  }, [data]);

  // Format axis
  const formatCompact = (num: number) => {
    if (num >= 1e12) return `${(num / 1e12).toFixed(1).replace('.', ',')}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(1).replace('.', ',')}M`;
    return num.toLocaleString('es-CO');
  };

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
        
        {/* Priority by Dimension Component */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
          <div className="px-5 md:px-6 py-4 md:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start">
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-snug">Prioridad por Dimensión</h4>
              <div className="text-[11px] text-slate-500 font-medium mt-1">Distribución del nivel de prioridad ajustado</div>
            </div>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md tracking-wider uppercase">Apiladas</span>
          </div>
          <div className="p-4 md:p-6 flex-1 flex flex-col min-h-[300px]">
            {priorityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={priorityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#334155' : '#e2e8f0'} />
                  <XAxis dataKey="subject" tick={{ fill: axisColor, fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '10px', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)' }}
                    itemStyle={{ fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} />
                  <Bar name="Alta / Muy Alta" dataKey="alta" stackId="a" fill="#28A745" radius={[0, 0, 4, 4]} />
                  <Bar name="Media" dataKey="media" stackId="a" fill="#FFC107" />
                  <Bar name="Baja / Otras" dataKey="baja" stackId="a" fill="#DC3545" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-slate-400 font-medium h-full flex items-center justify-center">No hay suficientes datos</div>
            )}
          </div>
        </motion.div>

        {/* Bar Chart Component */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
          <div className="px-5 md:px-6 py-4 md:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start">
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-snug">Presupuesto por Dimensión</h4>
              <div className="text-[11px] text-slate-500 font-medium mt-1">Acumulado del valor de proyectos en COP</div>
            </div>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md tracking-wider uppercase">Barras</span>
          </div>
          <div className="p-4 md:p-6 flex-1 flex flex-col min-h-[300px]">
            <div className="flex-1 relative">
              {displayDimData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={displayDimData} layout="vertical" margin={{ left: -10, right: 20, top: 0, bottom: 0 }}>
                    <XAxis type="number" tickFormatter={formatCompact} stroke={axisColor} fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" width={110} stroke={axisColor} fontSize={9} axisLine={false} tickLine={false} tick={{ fontWeight: 600 }} />
                    <Tooltip 
                      cursor={{ fill: isDark ? '#1e293b' : '#f8fafc' }}
                      contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '10px', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)' }}
                      formatter={(val: number) => [formatCOP(val), 'Presupuesto']}
                    />
                    <Bar 
                      dataKey="value" 
                      radius={[0, 4, 4, 0]}
                      onClick={(e) => onCrossFilter('Dimensión Candidato (ADE)', e.name)}
                      cursor="pointer"
                      barSize={24}
                    >
                      {displayDimData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="hover:opacity-80 transition-opacity" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400 font-medium">No hay datos</div>
              )}
            </div>
            {!showAllDim && dimensionData.length > 5 && (
              <button 
                onClick={() => setShowAllDim(true)}
                className="mt-4 text-[11px] font-black text-brand-blue hover:text-brand-blue-hover transition-colors text-center w-full bg-brand-blue/5 hover:bg-brand-blue/10 rounded-xl py-2.5 tracking-wider uppercase"
              >
                Ver todas ({dimensionData.length})
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
        
        {/* Pie Chart Component */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
          <div className="px-5 md:px-6 py-4 md:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start">
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-snug">Proyectos por Sector DNP</h4>
              <div className="text-[11px] text-slate-500 font-medium mt-1">Cantidad de iniciativas según clasificación</div>
            </div>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md tracking-wider uppercase">Donut</span>
          </div>
          <div className="p-4 md:p-6 flex-1 flex flex-col md:flex-row items-center gap-6 min-h-[260px] md:min-h-[300px]">
            {sectorData.length > 0 ? (
              <>
                <div className="w-full md:w-1/2 h-[220px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sectorData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        dataKey="value"
                        onClick={(e) => onCrossFilter('DNP Nom Sector', e.name)}
                        cursor="pointer"
                      >
                        {sectorData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="hover:opacity-80 transition-opacity" stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '10px', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)' }}
                        formatter={(val: number) => [`${val} proyectos`, 'Cantidad']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-black font-mono text-slate-800 dark:text-white leading-none">{data.length}</span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Total</span>
                  </div>
                </div>
                <div className="w-full md:w-1/2 flex flex-col gap-3 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                  {sectorData.map((s, i) => (
                    <div 
                      key={i} 
                      onClick={() => onCrossFilter('DNP Nom Sector', s.name)}
                      className="flex items-center gap-3 cursor-pointer group px-2 py-1 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                      <div className="flex-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-tight group-hover:text-brand-blue transition-colors line-clamp-2">{s.name}</div>
                      <div className="text-xs font-black font-mono text-slate-800 dark:text-white">{s.value}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="w-full text-center text-sm text-slate-400 font-medium py-10">No hay datos</div>
            )}
          </div>
        </motion.div>

        {/* Scatter Chart Component */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-shadow">
          <div className="px-5 md:px-6 py-4 md:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start">
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white leading-snug">Población vs Presupuesto</h4>
              <div className="text-[11px] text-slate-500 font-medium mt-1">Distribución y correlación de proyectos</div>
            </div>
            <span className="text-[9px] font-bold text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md tracking-wider uppercase">Puntos</span>
          </div>
          <div className="p-4 md:p-6 flex-1 flex flex-col min-h-[260px] md:min-h-[300px]">
            {data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 0, left: 0 }}>
                  <XAxis type="number" dataKey="Población impactada" name="Población" tickFormatter={formatCompact} stroke={axisColor} fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis type="number" dataKey="Presupuesto" name="Presupuesto" tickFormatter={formatCompact} stroke={axisColor} fontSize={10} axisLine={false} tickLine={false} />
                  <ZAxis type="number" dataKey="Puntaje ajustado c/DNP (0-100)" range={[50, 400]} name="Puntaje DNP" />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipText, borderRadius: '10px', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)', zIndex: 50 }}
                    formatter={(value: number, name: string) => {
                      if (name === 'Presupuesto') return formatCOP(value);
                      return value;
                    }}
                  />
                  <Scatter data={data} fill={COLORS[0]}>
                    {data.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} opacity={0.7} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400 font-medium">No hay datos</div>
            )}
          </div>
        </motion.div>
        
      </div>

      {/* Proyectos Prioritarios Section */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }} className="mt-4 md:mt-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-[10px] text-slate-400 font-black tracking-widest uppercase mb-1">Iniciativas Destacadas</div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">Proyectos de Mayor Presupuesto</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">
              Los proyectos con mayor asignación de recursos dentro de la selección actual.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1683B8]"></span>
              Top Rankings
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {data
            .filter(d => d.Presupuesto > 0)
            .sort((a, b) => (b.Presupuesto || 0) - (a.Presupuesto || 0))
            .slice(0, 9)
            .map((project, index) => {
              const esAlta = project['Nivel de prioridad ajustado'] === 'Muy Alta' || project['Nivel de prioridad ajustado'] === 'Alta';
              return (
                <div key={index} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all flex flex-col gap-3 relative overflow-hidden group">
                  {/* Colorful left border */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${esAlta ? 'bg-[#ffb74d]' : 'bg-[#1683B8]'}`}></div>
                  
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs font-mono text-white ${esAlta ? 'bg-gradient-to-br from-[#ffb74d] to-[#ef6c00]' : 'bg-gradient-to-br from-[#1683B8] to-[#0E5D85]'}`}>
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    {project['Nivel de prioridad ajustado'] && (
                      <span className={`text-[9px] font-bold tracking-widest uppercase px-2 py-1 rounded-md ${esAlta ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                        {project['Nivel de prioridad ajustado']}
                      </span>
                    )}
                  </div>
                  
                  <div>
                    <h5 className="text-sm font-bold text-slate-800 dark:text-white leading-snug line-clamp-2" title={project['Nombre completo del proyecto']}>
                      {project['Nombre completo del proyecto'] || 'Proyecto sin nombre'}
                    </h5>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{project['DNP Nom Sector']}</p>
                  </div>
                  
                  <div className="mt-auto pt-2">
                    <div className="text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 rounded-lg truncate">
                      {formatCOP(project.Presupuesto)}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-brand-blue/10 text-brand-blue border border-brand-blue/20 truncate max-w-full">
                        {project['Lugar de ejecución'] || 'No especificado'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          {data.length === 0 && (
             <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-10 text-slate-400 text-sm font-medium border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
               No hay proyectos para mostrar.
             </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
