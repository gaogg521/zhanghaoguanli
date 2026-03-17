import { Button, Card, Form, Input, InputNumber, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type KpiTask = {
  id: number;
  assignee_id: number;
  metric_type: string;
  target_value: number;
  period_start: string;
  period_end: string;
  status: string;
  completed_value: number;
};

export default function Kpi() {
  const [rows, setRows] = useState<KpiTask[]>([]);
  const [stats, setStats] = useState<{ total: number; completed: number; completion_rate: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [t, s] = await Promise.all([
        api.get('/kpi'),
        api.get('/kpi/stats').catch(() => ({ data: null })),
      ]);
      setRows(t.data);
      setStats(s?.data ?? null);
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `加载失败: ${msg}` : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/kpi', values);
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const updateCompleted = async (id: number, completed_value: number) => {
    try {
      await api.patch(`/kpi/${id}`, { completed_value });
      message.success('已更新');
      load();
    } catch {
      message.error('更新失败');
    }
  };

  return (
    <Card>
      <Typography.Title level={4}>绩效考核</Typography.Title>
      {stats && (
        <Space style={{ marginBottom: 16 }}>
          <Typography.Text>任务总数: {stats.total}</Typography.Text>
          <Typography.Text>已完成: {stats.completed}</Typography.Text>
          <Typography.Text>完成率: {stats.completion_rate}%</Typography.Text>
        </Space>
      )}

      <Form form={form} layout="inline" onFinish={onCreate} style={{ marginBottom: 16 }}>
        <Form.Item name="assignee_id" rules={[{ required: true }]}>
          <InputNumber placeholder="负责人用户ID" min={1} style={{ width: 130 }} />
        </Form.Item>
        <Form.Item name="metric_type" rules={[{ required: true }]}>
          <Select
            placeholder="指标类型"
            style={{ width: 120 }}
            options={[
              { value: 'followers', label: '涨粉' },
              { value: 'posts', label: '作品数' },
              { value: 'sales', label: '销售额' },
              { value: 'leads', label: '线索量' },
            ]}
          />
        </Form.Item>
        <Form.Item name="target_value" rules={[{ required: true }]}>
          <InputNumber placeholder="目标值" min={0} style={{ width: 100 }} />
        </Form.Item>
        <Form.Item name="period_start" rules={[{ required: true }]}>
          <Input placeholder="周期起 YYYY-MM-DD" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item name="period_end" rules={[{ required: true }]}>
          <Input placeholder="周期止 YYYY-MM-DD" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">
            新建任务
          </Button>
        </Form.Item>
      </Form>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={[
          { title: '负责人ID', dataIndex: 'assignee_id', width: 90 },
          { title: '指标', dataIndex: 'metric_type', width: 90 },
          { title: '目标', dataIndex: 'target_value', width: 80 },
          { title: '已完成', dataIndex: 'completed_value', width: 80 },
          { title: '周期', width: 180, render: (_: unknown, r: KpiTask) => `${r.period_start} ~ ${r.period_end}` },
          { title: '状态', dataIndex: 'status', width: 80 },
          {
            title: '操作',
            width: 120,
            render: (_: unknown, r: KpiTask) => (
              <Button size="small" onClick={() => updateCompleted(r.id, r.completed_value + 1)}>
                更新完成值
              </Button>
            ),
          },
        ]}
      />
    </Card>
  );
}
