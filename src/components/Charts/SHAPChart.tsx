import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { SHAPExplanation } from '../../data/cgLandRecords';

interface SHAPChartProps {
  data: SHAPExplanation[];
}

export function SHAPChart({ data }: SHAPChartProps) {
  const chartData = data.map(item => ({
    name: item.feature,
    value: item.shapValue,
    contribution: item.contribution,
  })).sort((a, b) => Math.abs(b.value) - Math.abs(a.value));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart 
        data={chartData} 
        layout="vertical"
        margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
      >
        <XAxis 
          type="number" 
          domain={[-0.2, 0.5]} 
          tick={{ fill: '#9ca3af', fontSize: 10 }}
          axisLine={{ stroke: '#4b5563' }}
          tickLine={{ stroke: '#4b5563' }}
        />
        <YAxis 
          type="category" 
          dataKey="name" 
          tick={{ fill: '#e5e7eb', fontSize: 11 }}
          axisLine={{ stroke: '#4b5563' }}
          tickLine={false}
          width={75}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#1f2937', 
            border: '1px solid #374151',
            borderRadius: '8px',
            color: '#fff'
          }}
          formatter={(value) => [`${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(3)}`, 'SHAP Value']}
        />
        <ReferenceLine x={0} stroke="#6b7280" />
        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
          {chartData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={entry.contribution === 'positive' ? '#ef4444' : '#22c55e'} 
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

