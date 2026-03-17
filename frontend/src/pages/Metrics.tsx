import { Button, Card, Form, Input, InputNumber, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { ChartPanel, type ChartDataItem, type ChartType } from '../components/ChartPanel';

type Account = { id: number; handle: string; platform_id: number };
type Platform = { id: number; name: string };
type Metric = {
  id: number;
  account_id: number;
  date: string;
  followers_new: number;
  posts_count: number;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  live_sessions: number;
  live_viewers: number;
  live_sales_amount: number;
  live_sales_count: number;
  leads_count: number;
};

const METRIC_OPTIONS = [
  { value: 'followers_new', label: '新增粉丝' },
  { value: 'posts_count', label: '作品数' },
  { value: 'plays', label: '播放' },
  { value: 'likes', label: '点赞' },
  { value: 'comments', label: '评论' },
  { value: 'shares', label: '转发' },
  { value: 'live_sessions', label: '在线观看人数' },
  { value: 'live_sales_amount', label: '历史总观看人数' },
  { value: 'leads_count', label: '线索数' },
];

export default function Metrics() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rows, setRows] = useState<Metric[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<number | undefined>();
  const [platformId, setPlatformId] = useState<number | undefined>();
  const [chartType, setChartType] = useState<ChartType>('line');
  const [chartMetric, setChartMetric] = useState<string>('plays');
  const [chartGroupBy, setChartGroupBy] = useState<'date' | 'account'>('date');

  const load = async () => {
    setLoading(true);
    try {
      const [p, a, m] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/metrics', {
          params: { account_id: accountId, platform_id: platformId, date_from: dateFrom, date_to: dateTo },
        }),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setRows(m.data);
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `加载失败: ${msg}` : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [accountId, platformId, dateFrom, dateTo]);

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/metrics', values);
      message.success('已添加');
      form.resetFields();
      load();
    } catch {
      message.error('添加失败');
    }
  };

  const chartData = useMemo((): ChartDataItem[] => {
    const key = chartMetric as keyof Metric;
    if (!rows.length || !(key in (rows[0] ?? {}))) return [];
    if (chartGroupBy === 'date') {
      const byDate: Record<string, number> = {};
      for (const r of rows) {
        byDate[r.date] = (byDate[r.date] ?? 0) + Number((r as Record<string, unknown>)[key] ?? 0);
      }
      return Object.entries(byDate)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, value]) => ({ name, value }));
    }
    const byAccount: Record<string, number> = {};
    for (const r of rows) {
      const label = accounts.find((a) => a.id === r.account_id)?.handle ?? `账号${r.account_id}`;
      byAccount[label] = (byAccount[label] ?? 0) + Number((r as Record<string, unknown>)[key] ?? 0);
    }
    return Object.entries(byAccount)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }));
  }, [rows, accounts, chartMetric, chartGroupBy]);

  const onExport = async () => {
    try {
      const params: Record<string, string> = {};
      if (accountId != null) params.account_id = String(accountId);
      if (platformId != null) params.platform_id = String(platformId);
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const { data } = await api.get<string>('/metrics/export/csv', { params, responseType: 'text' });
      const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'account_metrics.csv';
      a.click();
      URL.revokeObjectURL(url);
      message.success('已导出');
    } catch {
      message.error('导出失败');
    }
  };

  return (
    <Card>
      <Typography.Title level={4}>数据监测</Typography.Title>
      <Space style={{ marginBottom: 16 }}>
        <Select
          placeholder="按账号"
          allowClear
          style={{ width: 180 }}
          value={accountId}
          onChange={setAccountId}
          options={accounts.map((a) => ({
            value: a.id,
            label: `${platforms.find((p) => p.id === a.platform_id)?.name || ''} ${a.handle}`,
          }))}
        />
        <Select
          placeholder="按平台"
          allowClear
          style={{ width: 140 }}
          value={platformId}
          onChange={setPlatformId}
          options={platforms.map((p) => ({ value: p.id, label: p.name }))}
        />
        <Input placeholder="开始日期 YYYY-MM-DD" style={{ width: 150 }} onChange={(e) => setDateFrom(e.target.value || null)} />
        <Input placeholder="结束日期 YYYY-MM-DD" style={{ width: 150 }} onChange={(e) => setDateTo(e.target.value || null)} />
        <Button onClick={onExport}>导出 CSV</Button>
      </Space>

      <ChartPanel
        title="数据图表"
        chartType={chartType}
        onChartTypeChange={setChartType}
        data={chartData}
        height={300}
        extra={
          <Space>
            <Select
              value={chartMetric}
              onChange={setChartMetric}
              options={METRIC_OPTIONS}
              style={{ width: 120 }}
            />
            <Select
              value={chartGroupBy}
              onChange={setChartGroupBy}
              options={[
                { value: 'date', label: '按日期' },
                { value: 'account', label: '按账号' },
              ]}
              style={{ width: 100 }}
            />
          </Space>
        }
      />

      <Form form={form} layout="inline" onFinish={onCreate} style={{ marginBottom: 16 }}>
        <Form.Item name="account_id" rules={[{ required: true }]}>
          <Select
            placeholder="账号"
            style={{ width: 160 }}
            options={accounts.map((a) => ({ value: a.id, label: a.handle }))}
          />
        </Form.Item>
        <Form.Item name="date" rules={[{ required: true }]}>
          <Input placeholder="YYYY-MM-DD" style={{ width: 130 }} />
        </Form.Item>
        <Form.Item name="followers_new" initialValue={0}>
          <InputNumber placeholder="新增粉丝" min={0} style={{ width: 100 }} />
        </Form.Item>
        <Form.Item name="posts_count" initialValue={0}>
          <InputNumber placeholder="作品数" min={0} style={{ width: 80 }} />
        </Form.Item>
        <Form.Item name="plays" initialValue={0}>
          <InputNumber placeholder="播放" min={0} style={{ width: 90 }} />
        </Form.Item>
        <Form.Item name="likes" initialValue={0}>
          <InputNumber placeholder="点赞" min={0} style={{ width: 80 }} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">
            录入
          </Button>
        </Form.Item>
      </Form>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        scroll={{ x: 1200 }}
        columns={[
          { title: '日期', dataIndex: 'date', width: 110 },
          {
            title: '账号',
            dataIndex: 'account_id',
            width: 100,
            render: (v: number) => accounts.find((a) => a.id === v)?.handle || v,
          },
          { title: '新增粉丝', dataIndex: 'followers_new', width: 90 },
          { title: '作品数', dataIndex: 'posts_count', width: 80 },
          { title: '播放', dataIndex: 'plays', width: 90 },
          { title: '点赞', dataIndex: 'likes', width: 80 },
          { title: '评论', dataIndex: 'comments', width: 80 },
          { title: '转发', dataIndex: 'shares', width: 80 },
          { title: '在线观看人数', dataIndex: 'live_sessions', width: 100 },
          { title: '历史总观看人数', dataIndex: 'live_sales_amount', width: 110 },
          { title: '线索数', dataIndex: 'leads_count', width: 80 },
        ]}
      />
    </Card>
  );
}
