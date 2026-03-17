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
import {
  ReloadOutlined,
  UploadOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

// 参考图：浅色简约、主按钮深色、状态/风险标签与彩色头像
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

/** 参考图头像色板：蓝、绿、橙、红、紫、粉 */
const AVATAR_COLORS = ['#1890ff', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#eb2f96'];
function avatarColor(id: number): string {
  return AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
}

type Platform = { id: number; key: string; name: string };
type Account = {
  id: number;
  platform_id: number;
  handle: string;
  display_name: string;
  avatar_url: string;
  region: string;
  language: string;
  follower_count: number;
  certification_type: string;
  tags: string;
  account_type: string;
  bound_ip: string;
  bound_device: string;
  status: string;
  risk_level: string;
  works_count: number;
  views: number;
  likes: number;
  comments: number;
  home_url: string;
  notes: string;
};

// 数字简写：1.2M, 876.5K
function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

const STATUS_OPTIONS = [
  { value: 'active', label: '正常', color: '#52c41a' },
  { value: 'risk', label: '风险', color: '#faad14' },
  { value: 'banned', label: '封禁', color: '#ff4d4f' },
  { value: 'paused', label: '暂停', color: '#8c8c8c' },
  { value: 'archived', label: '封禁', color: '#ff4d4f' },
  { value: 'abnormal', label: '风险', color: '#faad14' },
];

const RISK_OPTIONS: { value: string; label: string; bg: string; text: string }[] = [
  { value: 'none', label: '无', bg: '#f5f5f5', text: '#8c8c8c' },
  { value: 'low', label: '低', bg: '#f6ffed', text: '#389e0d' },
  { value: 'medium', label: '中', bg: '#fff7e6', text: '#d46b08' },
  { value: 'high', label: '高', bg: '#fff2f0', text: '#cf1322' },
];

function statusLabel(s: string): string {
  const o = STATUS_OPTIONS.find((x) => x.value === s);
  return o?.label ?? s;
}

function statusColor(s: string): string {
  const o = STATUS_OPTIONS.find((x) => x.value === s);
  return o?.color ?? '#8c8c8c';
}

export default function Accounts() {
  const navigate = useNavigate();
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [rows, setRows] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<number | undefined>();
  const [filterStatus, setFilterStatus] = useState<string | undefined>();
  const [filterAccountType, setFilterAccountType] = useState<string | undefined>();
  const [filterRegion, setFilterRegion] = useState<string | undefined>();
  const [filterLanguage, setFilterLanguage] = useState<string | undefined>();
  const [filterRiskLevel, setFilterRiskLevel] = useState<string | undefined>();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = {};
      if (filterPlatform != null) params.platform_id = filterPlatform;
      if (filterStatus) params.status = filterStatus;
      if (filterAccountType) params.account_type = filterAccountType;
      if (filterRegion) params.region = filterRegion;
      if (filterLanguage) params.language = filterLanguage;
      if (filterRiskLevel) params.risk_level = filterRiskLevel;
      const [p, a] = await Promise.all([
        api.get('/platforms'),
        api.get('/accounts', { params }),
      ]);
      setPlatforms(p.data);
      setRows(Array.isArray(a.data) ? a.data : []);
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg ? `加载失败: ${msg}` : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [
    filterPlatform,
    filterStatus,
    filterAccountType,
    filterRegion,
    filterLanguage,
    filterRiskLevel,
  ]);

  const onCreate = async (values: Record<string, unknown>) => {
    try {
      await api.post('/accounts', values);
      message.success('已创建');
      addForm.resetFields();
      setAddModalOpen(false);
      load();
    } catch {
      message.error('创建失败');
    }
  };

  const openAddModal = () => {
    addForm.setFieldsValue({
      platform_id: filterPlatform ?? undefined,
      region: filterRegion ?? 'HK',
      language: filterLanguage ?? 'zh-HK',
      status: 'active',
      risk_level: 'none',
      follower_count: 0,
      works_count: 0,
      views: 0,
      likes: 0,
      comments: 0,
    });
    setAddModalOpen(true);
  };

  const openEditModal = (r: Account) => {
    setEditingAccount(r);
    editForm.setFieldsValue({
      platform_id: r.platform_id,
      handle: r.handle,
      display_name: r.display_name,
      avatar_url: r.avatar_url || undefined,
      region: r.region,
      language: r.language,
      status: r.status,
      risk_level: r.risk_level || 'none',
      account_type: r.account_type || undefined,
      bound_ip: r.bound_ip || undefined,
      bound_device: r.bound_device || undefined,
      follower_count: r.follower_count,
      works_count: r.works_count,
      views: r.views,
      likes: r.likes,
      comments: r.comments,
      certification_type: r.certification_type || undefined,
      tags: r.tags || undefined,
      home_url: r.home_url || undefined,
      notes: r.notes || undefined,
    });
    setEditModalOpen(true);
  };

  const onUpdate = async (values: Record<string, unknown>) => {
    if (!editingAccount) return;
    try {
      await api.patch(`/accounts/${editingAccount.id}`, values);
      message.success('已更新');
      setEditModalOpen(false);
      setEditingAccount(null);
      load();
    } catch {
      message.error('更新失败');
    }
  };

  const onDelete = async (id: number) => {
    await api.delete(`/accounts/${id}`);
    message.success('已删除');
    load();
  };

  const onBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先勾选账号');
      return;
    }
    try {
      await api.post('/accounts/batch_delete', { account_ids: selectedRowKeys });
      message.success(`已解绑 ${selectedRowKeys.length} 个账号`);
      setSelectedRowKeys([]);
      load();
    } catch {
      message.error('批量解绑失败');
    }
  };

  const onExport = async () => {
    try {
      const params: Record<string, string> = {};
      if (filterPlatform != null) params.platform_id = String(filterPlatform);
      if (filterStatus) params.status = filterStatus;
      if (filterAccountType) params.account_type = filterAccountType;
      if (filterRegion) params.region = filterRegion;
      if (filterLanguage) params.language = filterLanguage;
      if (filterRiskLevel) params.risk_level = filterRiskLevel;
      const { data } = await api.get<string>('/accounts/export/csv', {
        params,
        responseType: 'text',
      });
      const blob = new Blob([data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'accounts.csv';
      a.click();
      URL.revokeObjectURL(url);
      message.success('已导出');
    } catch {
      message.error('导出失败');
    }
  };

  const accountTypeOptions = [
    { value: '官方', label: '官方' },
    { value: '矩阵号', label: '矩阵号' },
    { value: '个人', label: '个人' },
  ];

  return (
    <ConfigProvider theme={THEME_REF}>
      <div className="accounts-page-ref">
        <Card className="accounts-card-ref">
          <Typography.Title level={4} style={{ marginBottom: 4, fontWeight: 600, color: '#262626' }}>
            账号管理
          </Typography.Title>
          <Typography.Text style={{ display: 'block', marginBottom: 20, color: '#8c8c8c', fontSize: 13 }}>
            管理所有社交媒体账号，监控数据与状态
          </Typography.Text>

          {/* 筛选 + 操作：与参考图一致 */}
          <Space style={{ marginBottom: 16 }} wrap align="center">
        <Select
          placeholder="全部平台"
          allowClear
          style={{ width: 130 }}
          value={filterPlatform}
          onChange={setFilterPlatform}
          options={platforms.map((p) => ({ value: p.id, label: p.name }))}
        />
        <Select
          placeholder="全部类型"
          allowClear
          style={{ width: 110 }}
          value={filterAccountType}
          onChange={setFilterAccountType}
          options={accountTypeOptions}
        />
        <Select
          placeholder="全部状态"
          allowClear
          style={{ width: 110 }}
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: 'active', label: '正常' },
            { value: 'risk', label: '风险' },
            { value: 'banned', label: '封禁' },
            { value: 'paused', label: '暂停' },
            { value: 'archived', label: '封禁' },
            { value: 'abnormal', label: '风险' },
          ]}
        />
        <Select
          placeholder="风险等级"
          allowClear
          style={{ width: 100 }}
          value={filterRiskLevel}
          onChange={setFilterRiskLevel}
          options={RISK_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
        />
        <Select
          placeholder="地区"
          allowClear
          style={{ width: 90 }}
          value={filterRegion}
          onChange={setFilterRegion}
          options={[
            { value: 'HK', label: 'HK' },
            { value: 'CN', label: 'CN' },
            { value: 'TW', label: 'TW' },
            { value: 'SG', label: 'SG' },
            { value: 'US', label: 'US' },
          ]}
        />
        <Select
          placeholder="语言"
          allowClear
          style={{ width: 95 }}
          value={filterLanguage}
          onChange={setFilterLanguage}
          options={[
            { value: 'zh-HK', label: 'zh-HK' },
            { value: 'zh-CN', label: 'zh-CN' },
            { value: 'zh-TW', label: 'zh-TW' },
            { value: 'en', label: 'en' },
          ]}
        />
        <Button icon={<ReloadOutlined />} onClick={() => load()}>
          刷新账号数据
        </Button>
        <Button icon={<UploadOutlined />} onClick={() => message.info('批量导入功能可在此接入 CSV 上传')}>
          批量导入
        </Button>
        <Button onClick={onExport}>导出 CSV</Button>
        <Button
          danger
          disabled={selectedRowKeys.length === 0}
          onClick={onBatchDelete}
        >
          批量解绑 ({selectedRowKeys.length})
        </Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAddModal}>
          添加账号
        </Button>
      </Space>

      <Table
        rowKey="id"
        className="accounts-table-ref"
        style={{ marginTop: 8 }}
        loading={loading}
        rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        dataSource={rows}
        scroll={{ x: 1400 }}
        columns={[
          {
            title: '账号',
            key: 'account',
            width: 200,
            fixed: 'left',
            render: (_: unknown, r: Account) => {
              const name = r.display_name || r.handle || `ID ${r.id}`;
              const sub = r.handle ? `${r.handle}` : '';
              const bg = r.avatar_url ? undefined : avatarColor(r.id);
              const accountId = r.id != null ? Number(r.id) : NaN;
              const canGo = Number.isInteger(accountId) && accountId > 0;
              return (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => canGo && navigate(`/accounts/${accountId}`)}
                  onKeyDown={(e) => e.key === 'Enter' && canGo && navigate(`/accounts/${accountId}`)}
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
            width: 90,
            align: 'right',
            render: (v: number) => formatNum(v ?? 0),
          },
          {
            title: '状态',
            dataIndex: 'status',
            width: 90,
            render: (s: string) => (
              <Space size={4}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: statusColor(s),
                  }}
                />
                {statusLabel(s)}
              </Space>
            ),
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
            title: '作品数',
            dataIndex: 'works_count',
            width: 80,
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
            title: '绑定IP',
            dataIndex: 'bound_ip',
            width: 120,
            ellipsis: true,
            render: (v: string) => v || '—',
          },
          {
            title: '设备',
            dataIndex: 'bound_device',
            width: 110,
            ellipsis: true,
            render: (v: string) => v || '—',
          },
          {
            title: '操作',
            key: 'actions',
            width: 120,
            fixed: 'right',
            render: (_: unknown, r: Account) => (
              <Space size={8}>
                <Button type="link" size="small" onClick={() => openEditModal(r)}>
                  编辑
                </Button>
                <Button
                  type="link"
                  danger
                  size="small"
                  onClick={() => onDelete(r.id)}
                >
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />

      {/* 新增账号 */}
      <Modal
        title="新增账号"
        open={addModalOpen}
        onCancel={() => setAddModalOpen(false)}
        footer={null}
        destroyOnClose
        width={640}
      >
        <Form
          form={addForm}
          layout="vertical"
          onFinish={onCreate}
          style={{ marginTop: 16 }}
        >
          <Form.Item name="platform_id" label="平台" rules={[{ required: true }]}>
            <Select
              options={platforms.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="选择平台"
            />
          </Form.Item>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="handle" label="账号/Handle" rules={[{ required: true }]}>
              <Input placeholder="@xxx" />
            </Form.Item>
            <Form.Item name="display_name" label="展示名">
              <Input placeholder="显示名称" />
            </Form.Item>
            <Form.Item name="avatar_url" label="头像链接">
              <Input placeholder="https://..." />
            </Form.Item>
          </Space>
          <Form.Item name="account_type" label="账号类型">
            <Select
              allowClear
              placeholder="官方/矩阵号/个人"
              options={accountTypeOptions}
            />
          </Form.Item>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="bound_ip" label="绑定IP">
              <Input placeholder="可选" />
            </Form.Item>
            <Form.Item name="bound_device" label="绑定设备">
              <Input placeholder="如 iPhone 15 Pro" />
            </Form.Item>
          </Space>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="follower_count" label="粉丝数" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="works_count" label="作品数" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="views" label="观看量" style={{ width: 120 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="likes" label="点赞量" style={{ width: 120 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="comments" label="评论量" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="status" label="状态">
              <Select
                options={[
                  { value: 'active', label: '正常' },
                  { value: 'risk', label: '风险' },
                  { value: 'banned', label: '封禁' },
                  { value: 'paused', label: '暂停' },
                ]}
              />
            </Form.Item>
            <Form.Item name="risk_level" label="风险等级">
              <Select
                options={RISK_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
              />
            </Form.Item>
            <Form.Item name="region" label="地区">
              <Select
                options={[
                  { value: 'HK', label: 'HK' },
                  { value: 'CN', label: 'CN' },
                  { value: 'TW', label: 'TW' },
                  { value: 'SG', label: 'SG' },
                  { value: 'US', label: 'US' },
                ]}
              />
            </Form.Item>
            <Form.Item name="language" label="语言">
              <Select
                options={[
                  { value: 'zh-HK', label: 'zh-HK' },
                  { value: 'zh-CN', label: 'zh-CN' },
                  { value: 'zh-TW', label: 'zh-TW' },
                  { value: 'en', label: 'en' },
                ]}
              />
            </Form.Item>
          </Space>
          <Form.Item name="home_url" label="主页链接">
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
            <Button onClick={() => setAddModalOpen(false)}>取消</Button>
          </Space>
        </Form>
      </Modal>

      {/* 编辑账号 */}
      <Modal
        title="编辑账号"
        open={editModalOpen}
        onCancel={() => {
          setEditModalOpen(false);
          setEditingAccount(null);
        }}
        footer={null}
        destroyOnClose
        width={640}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={onUpdate}
          style={{ marginTop: 16 }}
        >
          <Form.Item name="platform_id" label="平台" rules={[{ required: true }]}>
            <Select
              options={platforms.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="选择平台"
            />
          </Form.Item>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="handle" label="账号/Handle" rules={[{ required: true }]}>
              <Input placeholder="@xxx" />
            </Form.Item>
            <Form.Item name="display_name" label="展示名">
              <Input />
            </Form.Item>
            <Form.Item name="avatar_url" label="头像链接">
              <Input placeholder="https://..." />
            </Form.Item>
          </Space>
          <Form.Item name="account_type" label="账号类型">
            <Select allowClear options={accountTypeOptions} />
          </Form.Item>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="bound_ip" label="绑定IP">
              <Input />
            </Form.Item>
            <Form.Item name="bound_device" label="绑定设备">
              <Input />
            </Form.Item>
          </Space>
          <Space style={{ width: '100%' }} wrap>
            <Form.Item name="follower_count" label="粉丝数" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="works_count" label="作品数" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="views" label="观看量" style={{ width: 120 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="likes" label="点赞量" style={{ width: 120 }}>
              <Input type="number" min={0} />
            </Form.Item>
            <Form.Item name="comments" label="评论量" style={{ width: 100 }}>
              <Input type="number" min={0} />
            </Form.Item>
          </Space>
          <Space wrap>
            <Form.Item name="status" label="状态">
              <Select
                options={[
                  { value: 'active', label: '正常' },
                  { value: 'risk', label: '风险' },
                  { value: 'banned', label: '封禁' },
                  { value: 'paused', label: '暂停' },
                  { value: 'archived', label: '封禁' },
                  { value: 'abnormal', label: '风险' },
                ]}
              />
            </Form.Item>
            <Form.Item name="risk_level" label="风险等级">
              <Select
                options={RISK_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
              />
            </Form.Item>
            <Form.Item name="region" label="地区">
              <Select
                options={[
                  { value: 'HK', label: 'HK' },
                  { value: 'CN', label: 'CN' },
                  { value: 'TW', label: 'TW' },
                  { value: 'SG', label: 'SG' },
                  { value: 'US', label: 'US' },
                ]}
              />
            </Form.Item>
            <Form.Item name="language" label="语言">
              <Select
                options={[
                  { value: 'zh-HK', label: 'zh-HK' },
                  { value: 'zh-CN', label: 'zh-CN' },
                  { value: 'zh-TW', label: 'zh-TW' },
                  { value: 'en', label: 'en' },
                ]}
              />
            </Form.Item>
          </Space>
          <Form.Item name="home_url" label="主页链接">
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">
              保存
            </Button>
            <Button
              onClick={() => {
                setEditModalOpen(false);
                setEditingAccount(null);
              }}
            >
              取消
            </Button>
          </Space>
        </Form>
      </Modal>
        </Card>
      </div>
    </ConfigProvider>
  );
}
