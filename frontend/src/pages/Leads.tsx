import { Button, Card, Form, Input, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Account = { id: number; handle: string; platform_id: number };
type Platform = { id: number; name: string };
type Lead = {
  id: number;
  account_id: number;
  platform_id: number;
  contact: string;
  source: string;
  status: string;
  city: string;
  leave_time: string;
  notes: string;
};

export default function Leads() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rows, setRows] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [filterStatus, setFilterStatus] = useState<string | undefined>();
  const [filterSource, setFilterSource] = useState<string | undefined>();

  const load = async () => {
    setLoading(true);
    try {
      const [p, a, l] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/leads', { params: { status: filterStatus, source: filterSource } }),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setRows(l.data);
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `加载失败: ${msg}` : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterStatus, filterSource]);

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/leads', values);
      message.success('已添加');
      form.resetFields();
      load();
    } catch {
      message.error('添加失败');
    }
  };

  const onExport = async () => {
    try {
      const params = filterStatus ? { status: filterStatus } : {};
      const { data } = await api.get<string>('/leads/export/csv', { params, responseType: 'text' });
      const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leads.csv';
      a.click();
      URL.revokeObjectURL(url);
      message.success('已导出');
    } catch {
      message.error('导出失败');
    }
  };

  return (
    <Card>
      <Typography.Title level={4}>线索管理</Typography.Title>
      <Space style={{ marginBottom: 16 }}>
        <Select
          placeholder="状态"
          allowClear
          style={{ width: 120 }}
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: 'new', label: '新线索' },
            { value: 'contacted', label: '已联系' },
            { value: 'converted', label: '已转化' },
          ]}
        />
        <Select
          placeholder="来源"
          allowClear
          style={{ width: 120 }}
          value={filterSource}
          onChange={setFilterSource}
          options={[
            { value: 'dm', label: '私信' },
            { value: 'live', label: '直播' },
            { value: 'comment', label: '评论' },
            { value: 'homepage', label: '主页留资' },
          ]}
        />
        <Button onClick={onExport}>导出 CSV</Button>
      </Space>

      <Form form={form} layout="inline" onFinish={onCreate} style={{ marginBottom: 16 }}>
        <Form.Item name="account_id" rules={[{ required: true }]}>
          <Select
            placeholder="账号"
            style={{ width: 160 }}
            options={accounts.map((a) => ({ value: a.id, label: a.handle }))}
          />
        </Form.Item>
        <Form.Item name="platform_id" rules={[{ required: true }]}>
          <Select
            placeholder="平台"
            style={{ width: 120 }}
            options={platforms.map((p) => ({ value: p.id, label: p.name }))}
          />
        </Form.Item>
        <Form.Item name="contact">
          <Input placeholder="联系方式" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item name="source">
          <Select
            placeholder="来源"
            style={{ width: 100 }}
            options={[
              { value: 'dm', label: '私信' },
              { value: 'live', label: '直播' },
              { value: 'comment', label: '评论' },
              { value: 'homepage', label: '主页' },
            ]}
          />
        </Form.Item>
        <Form.Item name="city">
          <Input placeholder="城市" style={{ width: 100 }} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">
            添加线索
          </Button>
        </Form.Item>
      </Form>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 64 },
          {
            title: '账号',
            dataIndex: 'account_id',
            width: 100,
            render: (v: number) => accounts.find((a) => a.id === v)?.handle || v,
          },
          { title: '联系方式', dataIndex: 'contact', width: 140 },
          { title: '来源', dataIndex: 'source', width: 80 },
          { title: '状态', dataIndex: 'status', width: 80 },
          { title: '城市', dataIndex: 'city', width: 80 },
          { title: '留资时间', dataIndex: 'leave_time', width: 100 },
          { title: '备注', dataIndex: 'notes', ellipsis: true },
        ]}
      />
    </Card>
  );
}
