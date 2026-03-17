import { Button, Card, Input, Select, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Page } from '../lib/motion';

type DistTask = {
  id: number;
  draft_id: number;
  platform_id: number;
  account_id: number;
  scheduled_at: string;
  status: string;
  error_message: string;
};

type Platform = { id: number; key: string; name: string };
type Account = { id: number; handle: string; platform_id: number };

type Draft = { id: number; title: string };

type Filters = {
  draft_id?: number;
  platform_id?: number;
  account_id?: number;
  status?: string;
};

const STATUS_LABEL: Record<string, string> = {
  queued: '排队中',
  sent: '已发送',
  published: '已发布',
  failed: '失败',
  cancelled: '已取消',
};

const STATUS_OPTIONS = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));

const cellEllipsis = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const };

/** 表头筛选区：标签 + 下拉，单行不换行、对齐 */
const filterHeaderStyle = {
  display: 'flex' as const,
  alignItems: 'center' as const,
  gap: 8,
  flexWrap: 'nowrap' as const,
  whiteSpace: 'nowrap' as const,
  minHeight: 32,
};
const filterLabelStyle = { flexShrink: 0 as const, fontWeight: 600 };

export default function DistributionTasks() {
  const [rows, setRows] = useState<DistTask[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<Filters>({});

  const load = useCallback(async (f: Filters = filters) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {};
      if (f.draft_id != null) params.draft_id = f.draft_id;
      if (f.platform_id != null) params.platform_id = f.platform_id;
      if (f.account_id != null) params.account_id = f.account_id;
      if (f.status != null) params.status = f.status;

      const [t, p, a, d] = await Promise.all([
        api.get('/distribution_tasks', { params }),
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/drafts'),
      ]);
      setRows(t.data);
      setPlatforms(p.data);
      setAccounts(a.data);
      setDrafts(d.data);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, []);

  const applyFilter = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    load(next);
  };

  const resetFilters = () => {
    setFilters({});
    load({});
  };

  const hasActiveFilters = Object.values(filters).some((v) => v != null);

  const nameOfPlatform = (id: number) => platforms.find((x) => x.id === id)?.name || String(id);
  const nameOfAccount = (id: number) => {
    const acc = accounts.find((x) => x.id === id);
    if (!acc) return String(id);
    return `${nameOfPlatform(acc.platform_id)} ${acc.handle}`;
  };
  const nameOfDraft = (id: number) => drafts.find((x) => x.id === id)?.title || String(id);

  const statusTag = (s: string, err?: string) => {
    const color = s === 'published' ? 'green' : s === 'failed' ? 'red' : s === 'sent' ? 'blue' : s === 'cancelled' ? 'default' : 'default';
    const label = STATUS_LABEL[s] ?? s;
    const node = <Tag color={color}>{label}</Tag>;
    if (s === 'failed' && err) {
      return <Tooltip title={err}>{node}</Tooltip>;
    }
    return node;
  };

  const patch = async (id: number, body: Partial<DistTask>) => {
    try {
      await api.patch(`/distribution_tasks/${id}`, body);
      message.success('已更新');
      load();
    } catch {
      message.error('更新失败');
    }
  };

  return (
    <Page>
      <Card>
        <Typography.Title level={4}>分发任务</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          由已通过的稿件生成。排队中可标记已发送/已发布/失败；已发送可继续标记已发布或失败；失败可重置为排队重试。
        </Typography.Paragraph>

        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          scroll={{ x: 1300 }}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 72 },
            {
              title: (
                <div style={filterHeaderStyle}>
                  <span style={filterLabelStyle}>稿件</span>
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    placeholder="全部"
                    size="small"
                    style={{ flex: '1 1 auto', minWidth: 90, maxWidth: 160 }}
                    value={filters.draft_id}
                    onChange={(v) => applyFilter({ draft_id: v })}
                    options={drafts.map((d) => ({ value: d.id, label: d.title || `#${d.id}` }))}
                  />
                </div>
              ),
              dataIndex: 'draft_id',
              width: 200,
              ellipsis: true,
              render: (v: number) => {
                const title = nameOfDraft(v);
                return (
                  <Tooltip title={title || ''}>
                    <span style={{ display: 'block', ...cellEllipsis }}>{title || '-'}</span>
                  </Tooltip>
                );
              },
            },
            {
              title: (
                <div style={filterHeaderStyle}>
                  <span style={filterLabelStyle}>平台</span>
                  <Select
                    allowClear
                    placeholder="全部"
                    size="small"
                    style={{ flex: '1 1 auto', minWidth: 80, maxWidth: 120 }}
                    value={filters.platform_id}
                    onChange={(v) => applyFilter({ platform_id: v })}
                    options={platforms.map((p) => ({ value: p.id, label: p.name }))}
                  />
                </div>
              ),
              dataIndex: 'platform_id',
              render: (v: number) => nameOfPlatform(v),
              width: 160,
            },
            {
              title: (
                <div style={filterHeaderStyle}>
                  <span style={filterLabelStyle}>账号</span>
                  <Select
                    allowClear
                    showSearch
                    optionFilterProp="label"
                    placeholder="全部"
                    size="small"
                    style={{ flex: '1 1 auto', minWidth: 90, maxWidth: 160 }}
                    value={filters.account_id}
                    onChange={(v) => applyFilter({ account_id: v })}
                    options={accounts.map((a) => ({ value: a.id, label: nameOfAccount(a.id) }))}
                  />
                </div>
              ),
              dataIndex: 'account_id',
              width: 200,
              ellipsis: true,
              render: (v: number) => {
                const text = nameOfAccount(v);
                return (
                  <Tooltip title={text}>
                    <span style={{ display: 'block', ...cellEllipsis }}>{text}</span>
                  </Tooltip>
                );
              },
            },
            {
              title: (
                <div style={filterHeaderStyle}>
                  <span style={filterLabelStyle}>状态</span>
                  <Select
                    allowClear
                    placeholder="全部"
                    size="small"
                    style={{ flex: '1 1 auto', minWidth: 80, maxWidth: 100 }}
                    value={filters.status}
                    onChange={(v) => applyFilter({ status: v })}
                    options={STATUS_OPTIONS}
                  />
                  {hasActiveFilters && (
                    <Button type="link" size="small" onClick={resetFilters} style={{ flexShrink: 0, padding: '0 4px', height: 'auto' }}>
                      重置
                    </Button>
                  )}
                </div>
              ),
              dataIndex: 'status',
              width: 180,
              render: (v: string, r: DistTask) => statusTag(v, r.error_message),
            },
            {
              title: '计划时间',
              dataIndex: 'scheduled_at',
              width: 220,
              render: (v: string, r: DistTask) => (
                <Input
                  defaultValue={v}
                  placeholder="选填，如 2024-01-01 12:00"
                  style={{ width: '100%', maxWidth: 220 }}
                  onBlur={(e) => patch(r.id, { scheduled_at: e.target.value })}
                />
              ),
            },
            {
              title: '操作',
              width: 280,
              render: (_, r: DistTask) => {
                const isQueued = r.status === 'queued';
                const isSent = r.status === 'sent';
                const isEnd = r.status === 'published' || r.status === 'cancelled';
                return (
                  <Space wrap>
                    {(isQueued || isSent) && (
                      <>
                        {isQueued && <Button onClick={() => patch(r.id, { status: 'sent' })}>标记已发送</Button>}
                        <Button type="primary" onClick={() => patch(r.id, { status: 'published' })}>标记已发布</Button>
                        <Button danger onClick={() => patch(r.id, { status: 'failed' })}>标记失败</Button>
                      </>
                    )}
                    {r.status === 'failed' && (
                      <Button onClick={() => patch(r.id, { status: 'queued', error_message: '' })}>重置为排队</Button>
                    )}
                    {isEnd && <Typography.Text type="secondary">—</Typography.Text>}
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>
    </Page>
  );
}
