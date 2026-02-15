import { Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, Area, ComposedChart } from 'recharts';
import { TimeSeriesData } from '../../data/cgLandRecords';

interface TimeSeriesChartProps {
  data: TimeSeriesData[];
}

export function TimeSeriesChart({ data }: TimeSeriesChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <ComposedChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
        <defs>
          <linearGradient id="colorChange" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis 
          dataKey="date" 
          tick={{ fill: '#9ca3af', fontSize: 10 }}
          axisLine={{ stroke: '#4b5563' }}
          tickLine={{ stroke: '#4b5563' }}
        />
        <YAxis 
          tick={{ fill: '#9ca3af', fontSize: 10 }}
          axisLine={{ stroke: '#4b5563' }}
          tickLine={{ stroke: '#4b5563' }}
          domain={[0, 1]}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#1f2937', 
            border: '1px solid #374151',
            borderRadius: '8px',
            color: '#fff'
          }}
          formatter={(value, name) => [
            Number(value).toFixed(3),
            name === 'changeScore' ? 'Change Score' :
            name === 'ndvi' ? 'NDVI' :
            name === 'ndbi' ? 'NDBI' : String(name)
          ]}
        />
        <Legend 
          wrapperStyle={{ fontSize: '10px', color: '#9ca3af' }}
        />
        <Area 
          type="monotone" 
          dataKey="changeScore" 
          stroke="#ef4444" 
          fill="url(#colorChange)"
          name="Change Score"
        />
        <Line 
          type="monotone" 
          dataKey="ndvi" 
          stroke="#22c55e" 
          strokeWidth={2}
          dot={{ fill: '#22c55e', r: 3 }}
          name="NDVI"
        />
        <Line 
          type="monotone" 
          dataKey="ndbi" 
          stroke="#3b82f6" 
          strokeWidth={2}
          dot={{ fill: '#3b82f6', r: 3 }}
          name="NDBI"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

