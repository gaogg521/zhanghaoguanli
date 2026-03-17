import { Button, Card, Form, Input, Modal, Select, Space, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Platform = { id: number; key: string; name: string };
type Account = { id: number; handle: string; display_name: string; platform_id: number };
type Asset = {
  id: number;
  platform_id: number | null;
  account_id: number | null;
  approved_by_account_id: number | null;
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
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [rows, setRows] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [editVisible, setEditVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [p, a, list] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/assets'),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setRows(list.data);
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

  const openEdit = (r: Asset) => {
    setEditingId(r.id);
    editForm.setFieldsValue({
      platform_id: r.platform_id ?? undefined,
      account_id: r.account_id ?? undefined,
      approved_by_account_id: r.approved_by_account_id ?? undefined,
      title: r.title,
      type: r.type,
      source: r.source,
      path_or_url: r.path_or_url,
      tags: r.tags ?? '',
      notes: r.notes ?? '',
      status: r.status,
    });
    setEditVisible(true);
  };

  const onEditOk = async () => {
    if (editingId == null) return;
    try {
      const values = await editForm.validateFields();
      const payload: Record<string, unknown> = { ...values };
      if (values.account_id !== undefined) payload.account_id = values.account_id === null || values.account_id === '' ? null : Number(values.account_id);
      if (values.approved_by_account_id !== undefined) payload.approved_by_account_id = values.approved_by_account_id === null || values.approved_by_account_id === '' ? null : Number(values.approved_by_account_id);
      await api.patch(`/assets/${editingId}`, payload);
      message.success('已更新');
      setEditVisible(false);
      setEditingId(null);
      editForm.resetFields();
      load();
    } catch (e) {
      if ((e as { errorFields?: unknown[] })?.errorFields) return;
      message.error('更新失败');
    }
  };

  const accountLabel = (acc: Account) => {
    const plat = platforms.find((p) => p.id === acc.platform_id);
    return plat ? `${plat.name} ${acc.handle}` : acc.handle;
  };

  return (
    <Card>
      <Typography.Title level={4}>素材库</Typography.Title>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        展示标题、路径、发布状态；关联发起账户与审批账户，支持编辑。
      </Typography.Text>

      <Form form={form} layout="vertical" onFinish={onCreate} style={{ maxWidth: 840 }}>
        <Space style={{ width: '100%' }} wrap>
          <Form.Item name="platform_id" label="平台" style={{ width: 140 }}>
            <Select allowClear options={platforms.map((p) => ({ value: p.id, label: p.name }))} placeholder="可选" />
          </Form.Item>
          <Form.Item name="account_id" label="发起账户" style={{ width: 200 }}>
            <Select
              allowClear
              options={accounts.map((a) => ({ value: a.id, label: accountLabel(a) }))}
              placeholder="谁发起的"
            />
          </Form.Item>
          <Form.Item name="approved_by_account_id" label="审批账户" style={{ width: 200 }}>
            <Select
              allowClear
              options={accounts.map((a) => ({ value: a.id, label: accountLabel(a) }))}
              placeholder="谁审批的"
            />
          </Form.Item>
          <Form.Item name="type" label="类型" initialValue="video" style={{ width: 100 }}>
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
          <Form.Item name="source" label="来源" initialValue="local" style={{ width: 90 }}>
            <Select options={[{ value: 'local' }, { value: 'link' }]} />
          </Form.Item>
          <Form.Item name="status" label="发布状态" initialValue="ready" style={{ width: 100 }}>
            <Select options={[{ value: 'ready', label: 'ready' }, { value: 'used', label: 'used' }, { value: 'archived', label: 'archived' }]} />
          </Form.Item>
        </Space>

        <Form.Item name="title" label="标题" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="path_or_url" label="路径/链接" rules={[{ required: true }]}>
          <Input placeholder="例如 C:\\path\\file.mp4 或 https://..." />
        </Form.Item>
        <Form.Item name="tags" label="标签（逗号分隔）">
          <Input />
        </Form.Item>
        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={2} />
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
        scroll={{ x: 1000 }}
        columns={[
          { title: 'ID', dataIndex: 'id', width: 64 },
          {
            title: '平台',
            dataIndex: 'platform_id',
            width: 90,
            render: (v: number | null) => (v ? platforms.find((p) => p.id === v)?.name || v : '-'),
          },
          { title: '标题', dataIndex: 'title', width: 180, ellipsis: true },
          {
            title: '路径',
            dataIndex: 'path_or_url',
            width: 200,
            ellipsis: true,
            render: (v: string) => v || '-',
          },
          { title: '类型', dataIndex: 'type', width: 80 },
          {
            title: '发布状态',
            dataIndex: 'status',
            width: 90,
          },
          {
            title: '发起人',
            dataIndex: 'account_id',
            width: 120,
            render: (v: number | string | null) => {
              if (v == null || v === '') return '-';
              const id = Number(v);
              const acc = accounts.find((a) => a.id === id);
              return acc ? acc.handle : `#${id}`;
            },
          },
          {
            title: '审批人',
            dataIndex: 'approved_by_account_id',
            width: 120,
            render: (v: number | string | null) => {
              if (v == null || v === '') return '-';
              const id = Number(v);
              const acc = accounts.find((a) => a.id === id);
              return acc ? acc.handle : `#${id}`;
            },
          },
          {
            title: '操作',
            width: 120,
            fixed: 'right',
            render: (_: unknown, r: Asset) => (
              <Space>
                <Button size="small" onClick={() => openEdit(r)}>
                  编辑
                </Button>
                <Button danger size="small" onClick={() => onDelete(r.id)}>
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Modal title="编辑素材" open={editVisible} onOk={onEditOk} onCancel={() => { setEditVisible(false); setEditingId(null); editForm.resetFields(); }} destroyOnClose okText="保存" cancelText="取消" width={560}>
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="platform_id" label="平台">
            <Select allowClear options={platforms.map((p) => ({ value: p.id, label: p.name }))} placeholder="可选" />
          </Form.Item>
          <Form.Item name="account_id" label="发起账户">
            <Select allowClear options={accounts.map((a) => ({ value: a.id, label: accountLabel(a) }))} placeholder="谁发起的" />
          </Form.Item>
          <Form.Item name="approved_by_account_id" label="审批账户">
            <Select allowClear options={accounts.map((a) => ({ value: a.id, label: accountLabel(a) }))} placeholder="谁审批的" />
          </Form.Item>
          <Form.Item name="title" label="标题" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="path_or_url" label="路径/链接" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Space wrap>
            <Form.Item name="type" label="类型">
              <Select options={[{ value: 'video' }, { value: 'image' }, { value: 'audio' }, { value: 'text' }, { value: 'link' }]} style={{ width: 100 }} />
            </Form.Item>
            <Form.Item name="source" label="来源">
              <Select options={[{ value: 'local' }, { value: 'link' }]} style={{ width: 90 }} />
            </Form.Item>
            <Form.Item name="status" label="发布状态">
              <Select options={[{ value: 'ready' }, { value: 'used' }, { value: 'archived' }]} style={{ width: 100 }} />
            </Form.Item>
          </Space>
          <Form.Item name="tags" label="标签">
            <Input placeholder="逗号分隔" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
