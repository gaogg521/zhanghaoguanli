import { Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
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
  cover_url: string;
  scheduled_at: string;
  platform_payload: string;
  status: string;
  review_note: string;
};

function getPermissions(): string[] {
  try {
    const raw = localStorage.getItem('user_permissions');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function Drafts() {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [rows, setRows] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [formPlatformId, setFormPlatformId] = useState<number | undefined>();
  const [permissions, setPermissions] = useState<string[]>(() => getPermissions());

  const [distOpen, setDistOpen] = useState(false);
  const [distDraftId, setDistDraftId] = useState<number | null>(null);
  const [distPlatformIds, setDistPlatformIds] = useState<number[]>([]);
  const [distAccountIds, setDistAccountIds] = useState<number[]>([]);

  const [filterStatus, setFilterStatus] = useState<string | undefined>();
  const [filterPlatformId, setFilterPlatformId] = useState<number | undefined>();
  const [filterAccountId, setFilterAccountId] = useState<number | undefined>();
  const [filterKeyword, setFilterKeyword] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {};
      if (filterStatus) params.status = filterStatus;
      if (filterPlatformId != null) params.platform_id = filterPlatformId;
      if (filterAccountId != null) params.account_id = filterAccountId;
      if (filterKeyword.trim()) params.keyword = filterKeyword.trim();
      const [p, a, s, d, meRes] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/assets'),
        api.get('/drafts', { params }),
        localStorage.getItem('access_token') ? api.get('/auth/me').catch(() => ({ data: {} })) : Promise.resolve({ data: {} }),
      ]);
      setPlatforms(p.data);
      setAccounts(a.data);
      setAssets(s.data);
      setRows(d.data);
      const perms = meRes.data?.permissions ?? [];
      if (Array.isArray(perms) && perms.length) {
        localStorage.setItem('user_permissions', JSON.stringify(perms));
        setPermissions(perms);
      }
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filterStatus, filterPlatformId, filterAccountId]);

  const onSearch = () => {
    load();
  };

  const onResetFilters = () => {
    setFilterStatus(undefined);
    setFilterPlatformId(undefined);
    setFilterAccountId(undefined);
    setFilterKeyword('');
    setTimeout(load, 0);
  };

  useEffect(() => {
    if (localStorage.getItem('access_token') && permissions.length === 0) {
      api.get('/auth/me').then((r) => {
        const perms = r.data?.permissions ?? [];
        localStorage.setItem('user_permissions', JSON.stringify(perms));
        setPermissions(perms);
      }).catch(() => {});
    }
  }, [permissions.length]);

  const accountsByPlatform = formPlatformId != null
    ? accounts.filter((a) => a.platform_id === formPlatformId)
    : [];

  const accountLabel = (accId: number) => {
    const acc = accounts.find((x) => x.id === accId);
    if (!acc) return String(accId);
    const p = platforms.find((x) => x.id === acc.platform_id);
    return `${p?.name || acc.platform_id} ${acc.handle}`;
  };

  const statusLabel: Record<string, string> = {
    draft: '草稿',
    submitted: '待审核',
    approved: '已通过',
    rejected: '已驳回',
  };
  const statusTag = (s: string) => {
    const color = s === 'approved' ? 'green' : s === 'rejected' ? 'red' : s === 'submitted' ? 'blue' : 'default';
    return <Tag color={color}>{statusLabel[s] ?? s}</Tag>;
  };

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/drafts', { ...values, cover_url: values.cover_url ?? '', scheduled_at: values.scheduled_at ?? '', platform_payload: values.platform_payload ?? '{}' });
      message.success('已创建');
      form.resetFields();
      setFormPlatformId(undefined);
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
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg || '操作失败');
    }
  };

  const canApprove = permissions.includes('drafts_approve');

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
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          层级：平台 → 账号 → 稿件。先选平台，再选该平台下账号，稿件归属该账号。
        </Typography.Paragraph>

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
          <Form.Item label="平台" required>
            <Select
              placeholder="先选择平台"
              allowClear
              style={{ width: 200 }}
              value={formPlatformId}
              onChange={(v) => {
                setFormPlatformId(v);
                form.setFieldValue('account_id', undefined);
              }}
              options={platforms.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Form.Item>
          <Form.Item name="account_id" label="账号" rules={[{ required: true, message: '请先选平台再选账号' }]}>
            <Select
              placeholder={formPlatformId ? '选择该平台下账号' : '请先选择平台'}
              disabled={!formPlatformId}
              options={accountsByPlatform.map((a) => ({ value: a.id, label: accountLabel(a.id) }))}
            />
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

        <Card size="small" style={{ marginTop: 16, marginBottom: 0 }}>
          <Typography.Text type="secondary" style={{ marginRight: 8 }}>筛选</Typography.Text>
          <Space wrap align="center" style={{ marginBottom: 8 }}>
            <Select
              placeholder="状态"
              allowClear
              style={{ width: 120 }}
              value={filterStatus}
              onChange={setFilterStatus}
              options={[
                { value: 'draft', label: '草稿' },
                { value: 'submitted', label: '待审核' },
                { value: 'approved', label: '已通过' },
                { value: 'rejected', label: '已驳回' },
              ]}
            />
            <Select
              placeholder="平台"
              allowClear
              style={{ width: 140 }}
              value={filterPlatformId}
              onChange={setFilterPlatformId}
              options={platforms.map((p) => ({ value: p.id, label: p.name }))}
            />
            <Select
              placeholder="账号"
              allowClear
              style={{ width: 180 }}
              value={filterAccountId}
              onChange={setFilterAccountId}
              options={accounts.map((a) => ({ value: a.id, label: accountLabel(a.id) }))}
            />
            <Input
              placeholder="关键词（标题/正文）"
              allowClear
              style={{ width: 200 }}
              value={filterKeyword}
              onChange={(e) => setFilterKeyword(e.target.value)}
              onPressEnter={onSearch}
            />
            <Button type="primary" onClick={onSearch}>搜索</Button>
            <Button onClick={onResetFilters}>重置</Button>
          </Space>
        </Card>

        <Table
          rowKey="id"
          style={{ marginTop: 16 }}
          loading={loading}
          dataSource={rows}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 64 },
            {
              title: '平台',
              key: 'platform',
              width: 100,
              render: (_: unknown, r: Draft) => {
                const acc = accounts.find((x) => x.id === r.account_id);
                const p = acc ? platforms.find((x) => x.id === acc.platform_id) : null;
                return p?.name ?? '-';
              },
            },
            { title: '账号', dataIndex: 'account_id', width: 140, render: (v: number) => accountLabel(v) },
            {
              title: '标题',
              dataIndex: 'title',
              width: 220,
              ellipsis: true,
              render: (t: string) => (
                <Tooltip title={t}>
                  <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t ?? ''}</span>
                </Tooltip>
              ),
            },
            { title: '状态', dataIndex: 'status', render: (v: string) => statusTag(v), width: 100 },
            {
              title: '操作',
              render: (_, r) => (
                <Space wrap>
                  {r.status === 'draft' && <Button type="primary" onClick={() => review(r.id, 'submit')}>提审</Button>}
                  {r.status === 'submitted' && canApprove && (
                    <>
                      <Button type="primary" onClick={() => review(r.id, 'approve')}>通过</Button>
                      <Button danger onClick={() => review(r.id, 'reject')}>驳回</Button>
                    </>
                  )}
                  {r.status === 'submitted' && !canApprove && <Typography.Text type="secondary">等待管理员审核</Typography.Text>}
                  {r.status === 'approved' && (
                    <>
                      <Button onClick={() => distribute(r.id)}>生成分发任务</Button>
                      <Button onClick={() => openDistributeModal(r.id)}>多平台/多账号生成</Button>
                    </>
                  )}
                  {r.status === 'rejected' && <Button onClick={() => review(r.id, 'submit')}>再次提审</Button>}
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </Page>
  );
}
