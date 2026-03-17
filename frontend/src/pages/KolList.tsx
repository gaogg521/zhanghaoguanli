import {
  Button,
  Card,
  ConfigProvider,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { EditOutlined, LinkOutlined, PlusOutlined, ReloadOutlined, SyncOutlined, UploadOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const THEME_REF = {
  token: {
    colorPrimary: '#1f1f1f',
    colorBorder: '#e8e8e8',
    colorTextHeading: '#262626',
    borderRadius: 6,
  },
  components: {
    Table: {
      headerBg: '#fafafa',
      headerColor: '#262626',
    },
  },
};

const AVATAR_COLORS = ['#1890ff', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#eb2f96'];
function avatarColor(id: number): string {
  return AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
}

type Platform = { id: number; key: string; name: string };
type KolAccount = {
  id: number;
  platform_id: number;
  handle: string;
  display_name: string;
  avatar_url: string;
  home_url?: string;
  notes?: string;
  follower_count: number;
  status: string;
  risk_level: string;
  works_count: number;
  views: number;
  likes: number;
  comments: number;
};

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

const RISK_OPTIONS: { value: string; label: string; bg: string; text: string }[] = [
  { value: 'none', label: '无', bg: '#f5f5f5', text: '#8c8c8c' },
  { value: 'low', label: '低', bg: '#f6ffed', text: '#389e0d' },
  { value: 'medium', label: '中', bg: '#fff7e6', text: '#d46b08' },
  { value: 'high', label: '高', bg: '#fff2f0', text: '#cf1322' },
];

const KOL_PLATFORM_KEYS = ['youtube', 'tiktok'];

export default function KolList() {
  const navigate = useNavigate();
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [allAccounts, setAllAccounts] = useState<KolAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [refreshingStats, setRefreshingStats] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<number | undefined>();
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingKol, setEditingKol] = useState<KolAccount | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const kolPlatforms = platforms.filter((p) => KOL_PLATFORM_KEYS.includes((p.key || '').toLowerCase()));
  const filteredRows = filterPlatform
    ? allAccounts.filter((a) => a.platform_id === filterPlatform)
    : allAccounts;

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([
        api.get<Platform[]>('/platforms'),
        api.get<KolAccount[]>('/accounts'),
      ]);
      const pList = Array.isArray(pRes.data) ? pRes.data : [];
      setPlatforms(pList);
      const aList = Array.isArray(aRes.data) ? aRes.data : [];
      const kolIds = new Set(pList.filter((x) => KOL_PLATFORM_KEYS.includes((x.key || '').toLowerCase())).map((x) => x.id));
      setAllAccounts(aList.filter((a) => kolIds.has(a.platform_id)));
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `加载失败: ${msg}` : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onFetchVideos = (r: KolAccount) => {
    message.info(`获取「${r.display_name || r.handle}」的视频功能可在此接入平台 API（YouTube Data API / TikTok 等）`);
  };

  const onEdit = (r: KolAccount) => {
    setEditingKol(r);
    editForm.setFieldsValue({
      platform_id: r.platform_id,
      handle: r.handle,
      display_name: r.display_name || '',
      home_url: r.home_url || '',
      notes: r.notes || '',
    });
    setEditModalOpen(true);
  };

  const onEditSubmit = async (values: { platform_id: number; handle: string; display_name?: string; home_url?: string; notes?: string }) => {
    if (!editingKol) return;
    setEditLoading(true);
    try {
      await api.patch(`/accounts/${editingKol.id}`, {
        platform_id: values.platform_id,
        handle: values.handle.trim(),
        display_name: (values.display_name || '').trim() || values.handle.trim(),
        home_url: (values.home_url || '').trim() || '',
        notes: (values.notes || '').trim() || '',
      });
      message.success('已保存');
      setEditModalOpen(false);
      setEditingKol(null);
      load();
    } catch (err: unknown) {
      const msg = (err as { apiMessage?: string })?.apiMessage;
      message.error(msg || '保存失败');
    } finally {
      setEditLoading(false);
    }
  };

  const onRefreshOne = async (r: KolAccount) => {
    setUpdatingId(r.id);
    try {
      const { data } = await api.post<{ ok: boolean; updated: number; failed: number; errors?: string[] }>(
        '/accounts/refresh_kol_stats',
        { account_ids: [r.id] }
      );
      if (data.updated > 0) {
        message.success(`已更新「${r.display_name || r.handle}」的最新数据`);
      } else {
        message.warning(data.errors?.[0] || '该账号暂未拉取到数据（仅支持 YouTube 频道）');
      }
      load();
    } catch (err: unknown) {
      const msg = (err as { apiMessage?: string })?.apiMessage;
      message.error(msg || '更新失败');
    } finally {
      setUpdatingId(null);
    }
  };

  const onRefreshRealStats = async () => {
    setRefreshingStats(true);
    try {
      const { data } = await api.post<{ ok: boolean; updated: number; failed: number; errors?: string[] }>(
        '/accounts/refresh_kol_stats',
        {}
      );
      if (data.updated > 0) {
        message.success(`已从 YouTube 拉取最新数据：成功更新 ${data.updated} 条${data.failed > 0 ? `，${data.failed} 条拉取失败` : ''}`);
      } else if (data.failed > 0) {
        message.warning(`拉取完成但无更新：${data.failed} 条失败。请确认已配置 YOUTUBE_API_KEY 且 handle 为有效频道 ID 或用户名。`);
      } else {
        message.info('当前无 YouTube KOL 或无需更新');
      }
      if (data.errors?.length) {
        data.errors.forEach((err) => message.error(err, 3));
      }
      load();
    } catch (err: unknown) {
      const msg = (err as { apiMessage?: string })?.apiMessage;
      message.error(msg || '拉取最新数据失败');
    } finally {
      setRefreshingStats(false);
    }
  };

  const onAddKol = () => {
    addForm.resetFields();
    addForm.setFieldsValue({ platform_id: kolPlatforms[0]?.id ?? filterPlatform });
    setAddModalOpen(true);
  };

  const onAddSubmit = async (values: { platform_id: number; handle: string; display_name?: string; home_url?: string }) => {
    setAddLoading(true);
    try {
      await api.post('/accounts', {
        platform_id: values.platform_id,
        handle: values.handle.trim(),
        display_name: (values.display_name || '').trim() || values.handle.trim(),
        home_url: (values.home_url || '').trim() || '',
        status: 'active',
        risk_level: 'none',
        follower_count: 0,
        works_count: 0,
        views: 0,
        likes: 0,
        comments: 0,
      });
      message.success('已添加，可点击「获取最新真实数据」拉取该 KOL 的订阅数、视频数等');
      setAddModalOpen(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { apiMessage?: string })?.apiMessage;
      message.error(msg || '添加失败');
    } finally {
      setAddLoading(false);
    }
  };

  const onImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      message.warning('请选择 .csv 文件');
      return;
    }
    setImporting(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post<{ ok: boolean; created: number; skipped?: number }>('/accounts/import/kol', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success(`导入完成：新增 ${data.created} 条${data.skipped != null && data.skipped > 0 ? `，跳过 ${data.skipped} 条` : ''}`);
      load();
    } catch (err: unknown) {
      const msg = (err as { apiMessage?: string })?.apiMessage;
      message.error(msg || '导入失败');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ConfigProvider theme={THEME_REF}>
      <div className="accounts-page-ref">
        <Card className="accounts-card-ref">
          <Typography.Title level={4} style={{ marginBottom: 4, fontWeight: 600, color: '#262626' }}>
            KOL~KOC管理
          </Typography.Title>
          <Typography.Text style={{ display: 'block', marginBottom: 20, color: '#8c8c8c', fontSize: 13 }}>
            管理 YouTube、TikTok 等平台的 KOL/KOC，查看其视频与数据
          </Typography.Text>

          <Space style={{ marginBottom: 16 }} wrap align="center">
            <Select
              placeholder="全部平台"
              allowClear
              style={{ width: 140 }}
              value={filterPlatform}
              onChange={setFilterPlatform}
              options={kolPlatforms.map((p) => ({ value: p.id, label: p.name }))}
            />
            <Button icon={<ReloadOutlined />} onClick={() => load()}>
              刷新数据
            </Button>
            <Button
              type="primary"
              icon={<SyncOutlined />}
              loading={refreshingStats}
              onClick={onRefreshRealStats}
            >
              获取最新真实数据
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={onImportCsv}
            />
            <Button
              icon={<UploadOutlined />}
              loading={importing}
              onClick={() => fileInputRef.current?.click()}
            >
              导入 CSV
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={onAddKol}>
              新增 KOL
            </Button>
          </Space>

          <Modal
            title="新增 KOL / KOC"
            open={addModalOpen}
            onCancel={() => setAddModalOpen(false)}
            footer={null}
            destroyOnClose
            width={480}
          >
            <Form
              form={addForm}
              layout="vertical"
              onFinish={onAddSubmit}
              style={{ marginTop: 16 }}
            >
              <Form.Item
                name="platform_id"
                label="平台"
                rules={[{ required: true, message: '请选择平台' }]}
              >
                <Select
                  placeholder="选择 YouTube 或 TikTok"
                  options={kolPlatforms.map((p) => ({ value: p.id, label: p.name }))}
                />
              </Form.Item>
              <Form.Item
                name="handle"
                label="频道 ID / 用户名"
                rules={[{ required: true, message: '请输入频道 ID 或用户名' }]}
                extra="YouTube：填频道 ID（如 UCxxxx）或 @用户名（如 zackyo）"
              >
                <Input placeholder="例如 UCxxxx 或 zackyo" maxLength={120} />
              </Form.Item>
              <Form.Item name="display_name" label="显示名称（选填）">
                <Input placeholder="不填则用频道 ID/用户名" maxLength={120} />
              </Form.Item>
              <Form.Item name="home_url" label="频道链接（选填）">
                <Input placeholder="https://www.youtube.com/channel/..." maxLength={512} />
              </Form.Item>
              <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
                <Space>
                  <Button onClick={() => setAddModalOpen(false)}>取消</Button>
                  <Button type="primary" htmlType="submit" loading={addLoading}>
                    确定添加
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title="编辑 KOL 信息"
            open={editModalOpen}
            onCancel={() => { setEditModalOpen(false); setEditingKol(null); }}
            footer={null}
            destroyOnClose
            width={520}
          >
            <Form
              form={editForm}
              layout="vertical"
              onFinish={onEditSubmit}
              style={{ marginTop: 16 }}
            >
              <Form.Item name="platform_id" label="平台" rules={[{ required: true }]}>
                <Select
                  options={kolPlatforms.map((p) => ({ value: p.id, label: p.name }))}
                  placeholder="选择平台"
                />
              </Form.Item>
              <Form.Item name="handle" label="频道 ID / 用户名" rules={[{ required: true, message: '请输入' }]}>
                <Input placeholder="如 UCxxxx 或 @用户名" maxLength={120} />
              </Form.Item>
              <Form.Item name="display_name" label="显示名称">
                <Input placeholder="不填则用频道 ID/用户名" maxLength={120} />
              </Form.Item>
              <Form.Item name="home_url" label="频道链接">
                <Input placeholder="https://www.youtube.com/channel/..." maxLength={512} />
              </Form.Item>
              <Form.Item name="notes" label="频道简介">
                <Input.TextArea placeholder="选填" rows={4} maxLength={2000} showCount />
              </Form.Item>
              <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
                <Space>
                  <Button onClick={() => { setEditModalOpen(false); setEditingKol(null); }}>取消</Button>
                  <Button type="primary" htmlType="submit" loading={editLoading}>保存</Button>
                </Space>
              </Form.Item>
            </Form>
          </Modal>

          <Table
            rowKey="id"
            className="accounts-table-ref"
            style={{ marginTop: 8 }}
            loading={loading}
            dataSource={filteredRows}
            scroll={{ x: 1100 }}
            columns={[
              {
                title: 'KOL / 账号',
                key: 'account',
                width: 220,
                fixed: 'left',
                render: (_: unknown, r: KolAccount) => {
                  const name = r.display_name || r.handle || `ID ${r.id}`;
                  const sub = r.handle ? `${r.handle}` : '';
                  const bg = r.avatar_url ? undefined : avatarColor(r.id);
                  return (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/kol/${r.id}`)}
                      onKeyDown={(e) => e.key === 'Enter' && navigate(`/kol/${r.id}`)}
                      style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                    >
                      <Space>
                        <span
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: bg ?? '#f0f0f0',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}
                        >
                          {r.avatar_url ? (
                            <img
                              src={r.avatar_url}
                              alt=""
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            <span style={{ fontSize: 15, fontWeight: 600, color: '#fff' }}>
                              {(name || '?').charAt(0).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <div>
                          <div style={{ fontWeight: 500, color: '#262626' }}>{name}</div>
                          {sub && (
                            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{sub}</div>
                          )}
                        </div>
                      </Space>
                    </div>
                  );
                },
              },
              {
                title: '平台',
                dataIndex: 'platform_id',
                width: 100,
                render: (v: number) => platforms.find((p) => p.id === v)?.name ?? v,
              },
              {
                title: '粉丝数',
                dataIndex: 'follower_count',
                width: 95,
                align: 'right',
                render: (v: number) => formatNum(v ?? 0),
              },
              {
                title: '作品数',
                dataIndex: 'works_count',
                width: 85,
                align: 'right',
                render: (v: number) => (v ?? 0).toLocaleString(),
              },
              {
                title: '观看量',
                dataIndex: 'views',
                width: 95,
                align: 'right',
                render: (v: number) => formatNum(v ?? 0),
              },
              {
                title: '点赞量',
                dataIndex: 'likes',
                width: 95,
                align: 'right',
                render: (v: number) => formatNum(v ?? 0),
              },
              {
                title: '评论数',
                dataIndex: 'comments',
                width: 90,
                align: 'right',
                render: (v: number) => formatNum(v ?? 0),
              },
              {
                title: '风险',
                dataIndex: 'risk_level',
                width: 72,
                render: (v: string) => {
                  const o = RISK_OPTIONS.find((x) => x.value === (v || 'none'));
                  if (!o) return <Tag style={{ background: '#f5f5f5', color: '#8c8c8c', border: 'none' }}>无</Tag>;
                  return (
                    <Tag style={{ background: o.bg, color: o.text, border: 'none' }}>
                      {o.label}
                    </Tag>
                  );
                },
              },
              {
                title: '操作',
                key: 'actions',
                width: 320,
                fixed: 'right',
                render: (_: unknown, r: KolAccount) => {
                  let url = r.home_url?.trim();
                  if (!url && r.handle) {
                    const h = r.handle.trim();
                    const plat = platforms.find((p) => p.id === r.platform_id);
                    if (plat?.key?.toLowerCase() === 'youtube') {
                      url = h.startsWith('UC') && h.length === 24
                        ? `https://www.youtube.com/channel/${h}`
                        : `https://www.youtube.com/@${h.replace(/^@/, '')}`;
                    }
                  }
                  const btnBase = {
                    fontSize: 12,
                    padding: '2px 8px',
                    height: 26,
                    border: 'none',
                  } as const;
                  return (
                    <Space size={6} wrap style={{ alignItems: 'center' }}>
                      <Button
                        type="primary"
                        size="small"
                        style={{ ...btnBase, background: '#1890ff', color: '#fff' }}
                        onClick={() => navigate(`/kol/${r.id}`)}
                      >
                        查看详情
                      </Button>
                      <Button
                        size="small"
                        icon={<EditOutlined />}
                        style={{ ...btnBase, background: '#e6f4ff', color: '#1677ff' }}
                        onClick={() => onEdit(r)}
                      >
                        编辑
                      </Button>
                      <Button
                        size="small"
                        icon={<VideoCameraOutlined />}
                        style={{ ...btnBase, background: '#f6ffed', color: '#389e0d' }}
                        onClick={() => onFetchVideos(r)}
                      >
                        获取视频
                      </Button>
                      <Button
                        size="small"
                        icon={<SyncOutlined spin={updatingId === r.id} />}
                        loading={updatingId === r.id}
                        disabled={updatingId === r.id}
                        style={{ ...btnBase, background: '#fff7e6', color: '#d46b08' }}
                        onClick={() => onRefreshOne(r)}
                      >
                        {updatingId === r.id ? '更新中' : '一键更新'}
                      </Button>
                      {url && (
                        <Button
                          size="small"
                          icon={<LinkOutlined style={{ fontSize: 12 }} />}
                          style={{ ...btnBase, background: '#f0f5ff', color: '#1677ff', fontWeight: 500 }}
                          onClick={() => window.open(url!, '_blank', 'noopener,noreferrer')}
                        >
                          一键直达
                        </Button>
                      )}
                    </Space>
                  );
                },
              },
            ]}
          />
        </Card>
      </div>
    </ConfigProvider>
  );
}
