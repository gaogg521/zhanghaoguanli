import { Card, Select, Space, Typography } from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type ChartType = 'line' | 'bar' | 'pie' | 'area';

export type ChartDataItem = { name: string; value: number };

const CHART_COLORS = [
  '#1890ff',
  '#52c41a',
  '#faad14',
  '#eb2f96',
  '#722ed1',
  '#13c2c2',
  '#fa8c16',
  '#a0d911',
];

type ChartPanelProps = {
  title?: string;
  chartType: ChartType;
  onChartTypeChange: (t: ChartType) => void;
  data: ChartDataItem[];
  loading?: boolean;
  extra?: React.ReactNode;
  height?: number;
};

export function ChartPanel({
  title,
  chartType,
  onChartTypeChange,
  data,
  loading,
  extra,
  height = 320,
}: ChartPanelProps) {
  const chartTypes = [
    { value: 'line' as const, label: '折线图' },
    { value: 'bar' as const, label: '柱状图' },
    { value: 'area' as const, label: '面积图' },
    { value: 'pie' as const, label: '饼图' },
  ];

  const hasData = Array.isArray(data) && data.length > 0;

  const renderChart = () => {
    if (!hasData) {
      return (
        <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
          暂无数据
        </div>
      );
    }

    const common = {
      data,
      margin: { top: 8, right: 8, left: 8, bottom: 8 },
    };

    if (chartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius="75%"
              label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => [v ?? 0, '']} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      );
    }

    const cartesian = (
      <>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip formatter={(v) => [v ?? 0, '']} />
      </>
    );

    if (chartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <LineChart {...common}>
            {cartesian}
            <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 4 }} name="" />
          </LineChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <BarChart {...common}>
            {cartesian}
            <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} name="" />
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === 'area') {
      return (
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart {...common}>
            {cartesian}
            <Area type="monotone" dataKey="value" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.4} name="" />
          </AreaChart>
        </ResponsiveContainer>
      );
    }

    return null;
  };

  return (
    <Card
      title={title ? <Typography.Text strong>{title}</Typography.Text> : null}
      loading={loading}
      extra={
        <Space>
          {extra}
          <Select
            value={chartType}
            onChange={onChartTypeChange}
            options={chartTypes}
            style={{ width: 100 }}
          />
        </Space>
      }
      style={{ borderRadius: 14 }}
    >
      {renderChart()}
    </Card>
  );
}
