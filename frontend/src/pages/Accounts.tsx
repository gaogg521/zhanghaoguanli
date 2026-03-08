import { Button, Card, Form, Input, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Platform = { id: number; key: string; name: string };
type Account = {
  id: number;
  platform_id: number;
  handle: string;
  display_name: string;
  region: string;
  language: string;
  home_url: string;
  notes: string;
  status: string;
};

export default function Accounts() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [rows, setRows] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [p, a] = await Promise.all([api.get('/platforms'), api.get('/accounts')]);
      setPlatforms(p.data);
      setRows(a.data);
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
    platform_id: number;
    handle: string;
    display_name?: string;
    region?: string;
    language?: string;
    home_url?: string;
    notes?: string;
    status?: string;
  }) => {
    try {
      await api.post('/accounts', values);
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/accounts/${id}`);
    message.success('已删除');
    load();
  };

  return (
    <Card>
      <Typography.Title level={4}>账号</Typography.Title>

      <Form form={form} layout="vertical" onFinish={onCreate} style={{ maxWidth: 720 }}>
        <Form.Item name="platform_id" label="平台" rules={[{ required: true }]}>
          <Select
            options={platforms.map((p) => ({ value: p.id, label: `${p.name} (${p.key})` }))}
            placeholder="选择平台"
          />
        </Form.Item>
        <Form.Item name="handle" label="账号/Handle" rules={[{ required: true }]}>
          <Input placeholder="@xxx" />
        </Form.Item>
        <Form.Item name="display_name" label="展示名">
          <Input />
        </Form.Item>
        <Form.Item name="home_url" label="主页链接">
          <Input />
        </Form.Item>
        <Space style={{ width: '100%' }}>
          <Form.Item name="region" label="地区" initialValue="HK" style={{ flex: 1 }}>
            <Input />
          </Form.Item>
          <Form.Item name="language" label="语言" initialValue="zh-HK" style={{ flex: 1 }}>
            <Input />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="active" style={{ flex: 1 }}>
            <Select
              options={[
                { value: 'active', label: 'active' },
                { value: 'paused', label: 'paused' },
                { value: 'archived', label: 'archived' },
              ]}
            />
          </Form.Item>
        </Space>
        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          新增账号
        </Button>
      </Form>

      <Table
        rowKey="id"
        style={{ marginTop: 16 }}
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          {
            title: '平台',
            dataIndex: 'platform_id',
            render: (v) => platforms.find((p) => p.id === v)?.name || v,
          },
          { title: 'Handle', dataIndex: 'handle' },
          { title: '展示名', dataIndex: 'display_name' },
          { title: '状态', dataIndex: 'status', width: 120 },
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
