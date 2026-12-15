import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/formatters';

function CustomTooltip({ active, payload, label, symbol = '₹' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl bg-white/95 dark:bg-[#1E1E26]/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 px-3.5 py-2.5 shadow-lg text-xs">
      <p className="font-semibold text-neutral-900 dark:text-white mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-neutral-900 dark:text-white tabular-nums">
            {formatCurrency(entry.value, symbol)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function EarningsChart({
  data = [],
  mode = 'monthly',
  currencySymbol = '₹',
  height = 240,
}) {
  const { isDark } = useTheme();
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  const tickColor = isDark ? '#9CA3AF' : '#6B7280';

  if (mode === 'yearly') {
    return (
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: tickColor }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: tickColor }}
              tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
            />
            <Tooltip content={<CustomTooltip symbol={currencySymbol} />} />
            <Bar dataKey="earnings" name="Earnings" fill="#FACC15" radius={[8, 8, 0, 0]} maxBarSize={36} />
            <Bar dataKey="received" name="Received" fill="#10B981" radius={[8, 8, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="autozEarningsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FACC15" stopOpacity={0.38} />
              <stop offset="95%" stopColor="#FACC15" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="autozReceivedFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor }}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
          />
          <Tooltip content={<CustomTooltip symbol={currencySymbol} />} />
          <Area
            type="monotone"
            dataKey="earnings"
            name="Earnings"
            stroke="#EAB308"
            strokeWidth={2.4}
            fill="url(#autozEarningsFill)"
          />
          <Area
            type="monotone"
            dataKey="received"
            name="Received"
            stroke="#10B981"
            strokeWidth={2}
            fill="url(#autozReceivedFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
