import { Button, Card, Form, Input, Modal, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Platform = {
  id: number;
  key: string;
  name: string;
  owner?: string;
  purpose?: string;
  default_username?: string | null;
  default_password?: string | null;
};

/** Key 仅展示前 8 位，前 3 位明文其余打码 */
function maskKey(key: string): string {
  if (!key) return '';
  const visible = key.slice(0, 3);
  const rest = Math.min(8, key.length) - 3;
  return rest > 0 ? visible + '*'.repeat(rest) : visible;
}

export default function Platforms() {
  const [rows, setRows] = useState<Platform[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [editVisible, setEditVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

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

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/platforms', {
        key: values.key,
        name: values.name,
        owner: values.owner ?? '',
        purpose: values.purpose ?? '',
        default_username: values.default_username || null,
        default_password: values.default_password || null,
      });
      message.success('已创建');
      form.resetFields();
      load();
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `创建失败: ${msg}` : '创建失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/platforms/${id}`);
    message.success('已删除');
    load();
  };

  const openEdit = (r: Platform) => {
    setEditingId(r.id);
    editForm.setFieldsValue({
      key: r.key,
      name: r.name,
      owner: r.owner ?? '',
      purpose: r.purpose ?? '',
      default_username: r.default_username ?? '',
      default_password: '', // 不回填密码，留空表示不修改
    });
    setEditVisible(true);
  };

  const onEditOk = async () => {
    if (editingId == null) return;
    try {
      const values = await editForm.validateFields();
      const payload: Record<string, unknown> = {
        key: values.key,
        name: values.name,
        owner: values.owner || '',
        purpose: values.purpose || '',
        default_username: values.default_username || null,
      };
      if (values.default_password && String(values.default_password).trim() !== '') {
        payload.default_password = values.default_password;
      }
      await api.patch(`/platforms/${editingId}`, payload);
      message.success('已更新');
      setEditVisible(false);
      setEditingId(null);
      editForm.resetFields();
      load();
    } catch (e) {
      if ((e as { errorFields?: unknown })?.errorFields) return;
      message.error('更新失败');
    }
  };

  const onEditCancel = () => {
    setEditVisible(false);
    setEditingId(null);
    editForm.resetFields();
  };

  return (
    <Card>
      <Typography.Title level={4}>平台</Typography.Title>

      <Form layout="inline" form={form} onFinish={onCreate} style={{ marginBottom: 12 }}>
        <Form.Item name="key" rules={[{ required: true }]}>
          <Input placeholder="key (e.g. youtube)" style={{ width: 160 }} />
        </Form.Item>
        <Form.Item name="name" rules={[{ required: true }]}>
          <Input placeholder="名称" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item name="owner">
          <Input placeholder="使用人（可选）" style={{ width: 120 }} />
        </Form.Item>
        <Form.Item name="purpose">
          <Input placeholder="用途（可选）" style={{ width: 160 }} />
        </Form.Item>
        <Form.Item name="default_username">
          <Input placeholder="默认账号（可选）" style={{ width: 120 }} />
        </Form.Item>
        <Form.Item name="default_password">
          <Input placeholder="默认密码（可选）" style={{ width: 120 }} />
        </Form.Item>
        <Button type="primary" htmlType="submit">新增</Button>
      </Form>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={rows}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 64 },
          { title: 'Key', dataIndex: 'key', width: 100, render: (k: string) => maskKey(k ?? '') },
          { title: '名称', dataIndex: 'name', width: 100 },
          { title: '使用人', dataIndex: 'owner', width: 90, render: (v: string) => v || '-' },
          { title: '用途', dataIndex: 'purpose', width: 120, ellipsis: true, render: (v: string) => v || '-' },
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
            width: 140,
            render: (_, r) => (
              <Space>
                <Button onClick={() => openEdit(r)}>编辑</Button>
                <Button danger onClick={() => onDelete(r.id)}>
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title="编辑平台"
        open={editVisible}
        onOk={onEditOk}
        onCancel={onEditCancel}
        destroyOnClose
        okText="保存"
        cancelText="取消"
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="key" label="Key" rules={[{ required: true }]}>
            <Input placeholder="e.g. youtube" />
          </Form.Item>
          <Form.Item name="name" label="名称" rules={[{ required: true }]}>
            <Input placeholder="显示名称" />
          </Form.Item>
          <Form.Item name="owner" label="使用人（可选）">
            <Input placeholder="使用人" />
          </Form.Item>
          <Form.Item name="purpose" label="用途（可选）">
            <Input placeholder="用途" />
          </Form.Item>
          <Form.Item name="default_username" label="默认账号（可选）">
            <Input placeholder="占位展示用" />
          </Form.Item>
          <Form.Item name="default_password" label="默认密码（可选）">
            <Input.Password placeholder="留空则不修改" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
