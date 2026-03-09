import { Button, Card, Form, Input, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Platform = {
  id: number;
  key: string;
  name: string;
  default_username?: string | null;
  default_password?: string | null;
};

export default function Platforms() {
  const [rows, setRows] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/platforms');
      setRows(res.data);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onCreate = async (values: { key: string; name: string; default_username?: string; default_password?: string }) => {
    try {
      await api.post('/platforms', values);
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/platforms/${id}`);
    message.success('已删除');
    load();
  };

  return (
    <Card>
      <Typography.Title level={4}>平台</Typography.Title>

      <Form layout="inline" form={form} onFinish={onCreate} style={{ marginBottom: 12 }}>
        <Form.Item name="key" rules={[{ required: true }]}>
          <Input placeholder="key (e.g. youtube)" style={{ width: 180 }} />
        </Form.Item>
        <Form.Item name="name" rules={[{ required: true }]}>
          <Input placeholder="名称" style={{ width: 200 }} />
        </Form.Item>
        <Form.Item name="default_username">
          <Input placeholder="默认账号（可选）" style={{ width: 200 }} />
        </Form.Item>
        <Form.Item name="default_password">
          <Input placeholder="默认密码（可选）" style={{ width: 200 }} />
        </Form.Item>
        <Button type="primary" htmlType="submit">新增</Button>
      </Form>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 80 },
          { title: 'Key', dataIndex: 'key' },
          { title: '名称', dataIndex: 'name' },
          {
            title: '默认账号',
            dataIndex: 'default_username',
            render: (v) => (v ? String(v) : '-'),
          },
          {
            title: '默认密码(打码)',
            dataIndex: 'default_password',
            render: (v) => {
              if (!v) return '-';
              const s = String(v);
              if (s.length <= 2) return '*'.repeat(s.length);
              return s[0] + '*'.repeat(Math.max(2, s.length - 2)) + s[s.length - 1];
            },
          },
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
