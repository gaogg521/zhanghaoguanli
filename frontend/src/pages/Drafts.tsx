import { Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Page } from '../lib/motion';

type Account = { id: number; handle: string; platform_id: number };
type Platform = { id: number; key: string; name: string };
type Asset = { id: number; title: string };
type Draft = {
  id: number;
  account_id: number;
  asset_id: number | null;
  title: string;
  body: string;
  platform_payload: string;
  status: string;
  review_note: string;
};

export default function Drafts() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [rows, setRows] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const [distOpen, setDistOpen] = useState(false);
  const [distDraftId, setDistDraftId] = useState<number | null>(null);
  const [distPlatformIds, setDistPlatformIds] = useState<number[]>([]);
  const [distAccountIds, setDistAccountIds] = useState<number[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [p, a, s, d] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/assets'),
        api.get('/drafts'),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setAssets(s.data);
      setRows(d.data);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const accountLabel = (accId: number) => {
    const acc = accounts.find((x) => x.id === accId);
    if (!acc) return String(accId);
    const p = platforms.find((x) => x.id === acc.platform_id);
    return `${p?.name || acc.platform_id} ${acc.handle}`;
  };

  const statusTag = (s: string) => {
    const color = s === 'approved' ? 'green' : s === 'rejected' ? 'red' : s === 'submitted' ? 'blue' : 'default';
    return <Tag color={color}>{s}</Tag>;
  };

  const onCreate = async (values: { account_id: number; asset_id?: number | null; title: string; body?: string }) => {
    try {
      await api.post('/drafts', { ...values, platform_payload: '{}' });
      message.success('已创建');
      form.resetFields();
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const review = async (id: number, action: 'submit' | 'approve' | 'reject') => {
    try {
      await api.post(`/drafts/${id}/review`, { action, note: '' });
      message.success('已更新');
      load();
    } catch {
      message.error('操作失败');
    }
  };

  const distribute = async (id: number) => {
    try {
      await api.post(`/drafts/${id}/distribute`);
      message.success('已生成分发任务');
    } catch {
      message.error('生成失败');
    }
  };

  const openDistributeModal = (draftId: number) => {
    setDistDraftId(draftId);
    setDistPlatformIds([]);
    setDistAccountIds([]);
    setDistOpen(true);
  };

  const submitDistribute = async () => {
    if (!distDraftId) return;
    try {
      const params = new URLSearchParams();
      if (distPlatformIds.length) params.set('platform_ids', distPlatformIds.join(','));
      if (distAccountIds.length) params.set('account_ids', distAccountIds.join(','));
      const qs = params.toString();
      await api.post(`/drafts/${distDraftId}/distribute${qs ? `?${qs}` : ''}`);
      message.success('已生成分发任务');
      setDistOpen(false);
      load();
    } catch {
      message.error('生成失败');
    }
  };

  return (
    <Page>
      <Card>
        <Typography.Title level={4}>稿件</Typography.Title>

        <Modal
          open={distOpen}
          onCancel={() => setDistOpen(false)}
          onOk={submitDistribute}
          okText="生成分发任务"
          cancelText="取消"
          title="生成分发任务（多平台/多账号）"
        >
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
            选择平台 + 账号，生成 N×M 条分发任务。留空则使用稿件原账号/平台。
          </Typography.Paragraph>

          <Form layout="vertical">
            <Form.Item label="平台（可多选）">
              <Select
                mode="multiple"
                allowClear
                value={distPlatformIds}
                onChange={(v) => setDistPlatformIds(v as number[])}
                options={platforms.map((p) => ({ value: p.id, label: `${p.id} - ${p.name}` }))}
              />
            </Form.Item>
            <Form.Item label="账号（可多选）">
              <Select
                mode="multiple"
                allowClear
                value={distAccountIds}
                onChange={(v) => setDistAccountIds(v as number[])}
                options={accounts.map((a) => ({ value: a.id, label: accountLabel(a.id) }))}
              />
            </Form.Item>
          </Form>
        </Modal>

        <Form form={form} layout="vertical" onFinish={onCreate} style={{ maxWidth: 840 }}>
          <Form.Item name="account_id" label="账号" rules={[{ required: true }]}>
            <Select options={accounts.map((a) => ({ value: a.id, label: accountLabel(a.id) }))} />
          </Form.Item>
          <Form.Item name="asset_id" label="素材（可选）">
            <Select allowClear options={assets.map((a) => ({ value: a.id, label: `${a.id} - ${a.title}` }))} />
          </Form.Item>
          <Form.Item name="title" label="标题" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="body" label="正文">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            新增稿件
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
            { title: '状态', dataIndex: 'status', render: (v) => statusTag(v), width: 120 },
            {
              title: '操作',
              render: (_, r) => (
                <Space>
                  <Button onClick={() => review(r.id, 'submit')}>提审</Button>
                  <Button type="primary" onClick={() => review(r.id, 'approve')}>通过</Button>
                  <Button danger onClick={() => review(r.id, 'reject')}>驳回</Button>
                  <Button onClick={() => distribute(r.id)}>生成分发任务</Button>
                  <Button onClick={() => openDistributeModal(r.id)}>
                    多平台/多账号生成
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </Page>
  );
}
