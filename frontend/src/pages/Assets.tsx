import { Button, Card, Form, Input, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Platform = { id: number; key: string; name: string };
type Asset = {
  id: number;
  platform_id: number | null;
  title: string;
  type: string;
  source: string;
  path_or_url: string;
  tags: string;
  notes: string;
  status: string;
};

export default function Assets() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [rows, setRows] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [p, a] = await Promise.all([api.get('/platforms'), api.get('/assets')]);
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
    platform_id?: number | null;
    title: string;
    type?: string;
    source?: string;
    path_or_url: string;
    tags?: string;
    notes?: string;
    status?: string;
  }) => {
    try {
      await api.post('/assets', values);
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/assets/${id}`);
    message.success('已删除');
    load();
  };

  return (
    <Card>
      <Typography.Title level={4}>素材</Typography.Title>

      <Form form={form} layout="vertical" onFinish={onCreate} style={{ maxWidth: 840 }}>
        <Space style={{ width: '100%' }}>
          <Form.Item name="platform_id" label="平台" style={{ flex: 1 }}>
            <Select
              allowClear
              options={platforms.map((p) => ({ value: p.id, label: `${p.name} (${p.key})` }))}
              placeholder="可选"
            />
          </Form.Item>
          <Form.Item name="type" label="类型" initialValue="video" style={{ flex: 1 }}>
            <Select
              options={[
                { value: 'video', label: 'video' },
                { value: 'image', label: 'image' },
                { value: 'audio', label: 'audio' },
                { value: 'text', label: 'text' },
                { value: 'link', label: 'link' },
              ]}
            />
          </Form.Item>
          <Form.Item name="source" label="来源" initialValue="local" style={{ flex: 1 }}>
            <Select options={[{ value: 'local' }, { value: 'link' }]} />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="ready" style={{ flex: 1 }}>
            <Select options={[{ value: 'ready' }, { value: 'used' }, { value: 'archived' }]} />
          </Form.Item>
        </Space>

        <Form.Item name="title" label="标题" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="path_or_url" label="路径/链接" rules={[{ required: true }]}>
          <Input placeholder="例如 C:\\Users\\allenzhao\\.openclaw\\ROO\\5v5.mp4 或 https://..." />
        </Form.Item>
        <Form.Item name="tags" label="标签（逗号分隔）">
          <Input />
        </Form.Item>
        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          新增素材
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
            render: (v) => (v ? platforms.find((p) => p.id === v)?.name || v : '-'),
          },
          { title: '标题', dataIndex: 'title' },
          { title: '类型', dataIndex: 'type', width: 120 },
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
