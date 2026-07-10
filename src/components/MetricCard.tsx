import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon, GripVertical } from 'lucide-react';
import { BarChart, Bar, Cell, Tooltip, ResponsiveContainer } from 'recharts';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtext: string;
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  chartData?: { name: string; value: number; fill: string }[];
  percentageChange?: number;
  isDraggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  isDragging?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  icon: Icon,
  iconColor,
  iconBg,
  chartData,
  percentageChange,
  isDraggable,
  onDragStart,
  onDragOver,
  onDragEnd,
  isDragging,
}) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: isDragging ? 0.4 : 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      draggable={isDraggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      className={`bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-200 min-h-[148px] ${
        isDraggable ? 'cursor-grab active:cursor-grabbing select-none relative group' : ''
      } ${isDragging ? 'border-indigo-400 dark:border-indigo-500/50 shadow-lg ring-2 ring-indigo-500/10' : ''}`}
    >
      {isDraggable && (
        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-slate-300 dark:text-slate-600 hover:text-slate-500 dark:hover:text-slate-400">
          <GripVertical size={16} />
        </div>
      )}

      <div className={`flex items-start justify-between w-full ${isDraggable ? 'pr-3' : ''}`}>
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider font-display">
            {title}
          </span>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight font-display">
            {value}
          </h3>
        </div>

        <div className={`p-3.5 rounded-2xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0 shadow-xs`}>
          <Icon size={22} className="stroke-[2.5px]" />
        </div>
      </div>

      {chartData ? (
        <div className="flex items-end justify-between gap-4 pt-3.5 border-t border-slate-100/60 dark:border-slate-800/50 mt-auto">
          <div className="space-y-1 flex-1 min-w-0">
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-sans leading-snug truncate" title={subtext}>
              {subtext}
            </p>
            {percentageChange !== undefined && (
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md inline-flex items-center gap-0.5 font-mono ${
                percentageChange <= 0 
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' 
                  : 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
              }`}>
                {percentageChange <= 0 ? '↓' : '↑'} {Math.abs(percentageChange).toFixed(1)}% vs anterior
              </span>
            )}
          </div>

          <div className="w-16 h-8 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <Tooltip
                  cursor={{ fill: 'rgba(0, 0, 0, 0.04)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-slate-900 text-white px-2 py-1 rounded-lg text-[9px] font-mono shadow-md border border-slate-800">
                          <span className="font-bold">{payload[0].name}:</span> R${Number(payload[0].value).toFixed(0)}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="value" radius={[2, 2, 0, 0]} barSize={12}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400 dark:text-slate-500 font-sans pt-2 border-t border-transparent mt-auto">
          {subtext}
        </p>
      )}
    </motion.div>
  );
};
