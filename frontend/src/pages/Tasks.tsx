import { Button, Card, Form, Input, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Account = { id: number; handle: string; platform_id: number };
type Platform = { id: number; key: string; name: string };
type Asset = { id: number; title: string };
type Task = {
  id: number;
  account_id: number;
  asset_id: number | null;
  title: string;
  description: string;
  scheduled_at: string;
  status: string;
  retry_count: number;
  error_message: string;
};

export default function Tasks() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [rows, setRows] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [p, a, s, t] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/assets'),
        api.get('/tasks'),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setAssets(s.data);
      setRows(t.data);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onCreate = async (values: {
    account_id: number;
    asset_id?: number | null;
    title: string;
    description?: string;
    scheduled_at?: string;
    status?: string;
  }) => {
    try {
      await api.post('/tasks', values);
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/tasks/${id}`);
    message.success('已删除');
    load();
  };

  const accountLabel = (accId: number) => {
    const acc = accounts.find((x) => x.id === accId);
    if (!acc) return String(accId);
    const p = platforms.find((x) => x.id === acc.platform_id);
    return `${p?.name || acc.platform_id} ${acc.handle}`;
  };

  return (
    <Card>
      <Typography.Title level={4}>任务</Typography.Title>

      <Form form={form} layout="vertical" onFinish={onCreate} style={{ maxWidth: 840 }}>
        <Form.Item name="account_id" label="账号" rules={[{ required: true }]}>
          <Select options={accounts.map((a) => ({ value: a.id, label: accountLabel(a.id) }))} />
        </Form.Item>
        <Form.Item name="asset_id" label="素材（可选）">
          <Select allowClear options={assets.map((a) => ({ value: a.id, label: `${a.id} - ${a.title}` }))} />
        </Form.Item>
        <Form.Item name="title" label="任务标题" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Space style={{ width: '100%' }}>
          <Form.Item name="scheduled_at" label="计划时间(RFC3339，可空)" style={{ flex: 1 }}>
            <Input placeholder="2026-03-08T20:00:00+08:00" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="draft" style={{ flex: 1 }}>
            <Select options={[{ value: 'draft' }, { value: 'queued' }, { value: 'published' }, { value: 'failed' }, { value: 'cancelled' }]} />
          </Form.Item>
        </Space>
        <Button type="primary" htmlType="submit">
          新增任务
        </Button>
      </Form>

      <Table
        rowKey="id"
        style={{ marginTop: 16 }}
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          { title: '账号', dataIndex: 'account_id', render: (v) => accountLabel(v) },
          { title: '标题', dataIndex: 'title' },
          { title: '状态', dataIndex: 'status', width: 120 },
          { title: '重试', dataIndex: 'retry_count', width: 80 },
          {
            title: '操作',
            render: (_, r) => (
              <Space>
                <Button danger onClick={() => onDelete(r.id)}>
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Card>
  );
}
