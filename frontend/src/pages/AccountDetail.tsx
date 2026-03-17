import { ArrowLeftOutlined, ExportOutlined } from '@ant-design/icons';
import { Button, Card, Segmented, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api';

type Account = {
  id: number;
  platform_id: number;
  handle: string;
  display_name: string;
  avatar_url: string;
  follower_count: number;
  works_count: number;
  views: number;
  likes: number;
  comments: number;
  certification_type: string;
  bound_ip: string;
  bound_device: string;
  status: string;
  risk_level: string;
};

type MetricRow = {
  date: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  followers_new: number;
};

const AVATAR_COLORS = ['#1890ff', '#52c41a', '#fa8c16', '#f5222d', '#722ed1', '#eb2f96'];
function avatarColor(id: number): string {
  return AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

const CONTENT_TABS = [
  { key: 'plays', label: '播放量' },
  { key: 'likes', label: '互动量' },
  { key: 'comments', label: '评论量' },
  { key: 'shares', label: '转发量' },
  { key: 'followers_new', label: '粉丝量' },
];

// 模拟受众地区
const REGION_DATA = [
  { name: '广东', value: 18.2 },
  { name: '山东', value: 11.5 },
  { name: '河南', value: 9.8 },
  { name: '江苏', value: 8.6 },
  { name: '浙江', value: 7.2 },
  { name: '四川', value: 6.5 },
  { name: '湖北', value: 5.4 },
  { name: '福建', value: 4.8 },
  { name: '湖南', value: 4.2 },
  { name: '安徽', value: 3.8 },
].reverse();

const AGE_DATA = [
  { name: '18-24', value: 32 },
  { name: '25-34', value: 41 },
  { name: '35-44', value: 18 },
  { name: '45+', value: 9 },
];

const GENDER_DATA = [
  { name: '男', value: 65, color: '#1890ff' },
  { name: '女', value: 20, color: '#f5222d' },
  { name: '未知', value: 15, color: '#d9d9d9' },
];

const INTEREST_TAGS = ['游戏', '动漫', '手游', 'RPG', 'MMO', '电竞', '休闲', '科技', '资讯', '梗', '直播', '动作'];

const SENTIMENT_DATA = [
  { name: '正面', value: 67, color: '#52c41a' },
  { name: '负面', value: 25, color: '#f5222d' },
  { name: '中性', value: 8, color: '#d9d9d9' },
];

const KEYWORD_TAGS = ['画质', '服务器', 'bug', '氪金', '更新', '好玩', '平衡', '卡顿', '匹配', '不错', '内容', '活动'];

const HOT_TOPICS = [
  { rank: 1, topic: '游戏平衡性', pct: 12.5, trend: 'up' },
  { rank: 2, topic: '玩家反馈', pct: 8.3, trend: 'down' },
  { rank: 3, topic: '新版本内容', pct: 6.7, trend: 'up' },
];

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [metrics, setMetrics] = useState<MetricRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [contentTab, setContentTab] = useState('plays');
  const [range, setRange] = useState<'7' | '30' | '90'>('30');

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      setAccount(null);
      try {
        const [accRes, metricsRes] = await Promise.all([
          api.get<Account>(`/accounts/${id}`),
          api.get<MetricRow[]>(`/metrics`, { params: { account_id: id, date_from: range === '7' ? getDate(-7) : range === '90' ? getDate(-90) : getDate(-30), date_to: getDate(0) } }).catch(() => ({ data: [] })),
        ]);
        const acc = accRes.data;
        if (acc && typeof acc === 'object' && 'id' in acc) {
          setAccount(acc as Account);
        } else {
          setAccount(null);
        }
        setMetrics((metricsRes.data ?? []).slice(0, 31).reverse());
      } catch (err: unknown) {
        const axErr = err as { response?: { status: number }; apiMessage?: string };
        const status = axErr.response?.status;
        if (status === 404) {
          message.error('该账号不存在或已删除');
        } else if (status === 401) {
          message.error('请重新登录');
        } else if (status === 405) {
          message.error('请求方法不允许(405)。请重启前端(npm run dev)使代理生效，并确认后端已启动');
        } else {
          message.error(axErr.apiMessage || '加载失败');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id, range]);

  function getDate(offset: number): string {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  const chartData = metrics.map((m) => ({
    date: m.date.slice(5).replace('-', '/'),
    plays: m.plays,
    likes: m.likes,
    comments: m.comments,
    shares: m.shares,
    followers_new: m.followers_new,
  }));

  const lineKey = contentTab as keyof (typeof chartData)[0];
  const hasChartData = chartData.length > 0;

  if (loading && !account) {
    return (
      <div style={{ padding: 24, background: '#fff', minHeight: 400 }}>
        <Typography.Text type="secondary">加载中…</Typography.Text>
      </div>
    );
  }
  if (!account) {
    return (
      <div style={{ padding: 24, background: '#fff' }}>
        <Typography.Text type="secondary">该账号不存在或已删除，请返回列表重试。</Typography.Text>
        <div style={{ marginTop: 12 }}>
          <Button type="primary" onClick={() => navigate('/accounts')}>返回账号矩阵</Button>
        </div>
      </div>
    );
  }

  const name = account.display_name || account.handle || `ID ${account.id}`;
  const platformLabel = `P: ${account.bound_ip || '—'}`;

  return (
    <div className="account-detail-page" style={{ background: '#fff', minHeight: '100%', paddingBottom: 24 }}>
      {/* 返回 */}
      <div style={{ marginBottom: 16 }}>
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/accounts')} style={{ color: '#666' }}>
          返回概览
        </Button>
      </div>

      {/* 账号信息头 */}
      <Card size="small" style={{ marginBottom: 20, background: '#fafafa', border: '1px solid #f0f0f0' }} bodyStyle={{ padding: '20px 24px' }}>
        <Space align="start" size={20}>
          <span
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: account.avatar_url ? undefined : avatarColor(account.id),
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {account.avatar_url ? (
              <img src={account.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>{(name || '?').slice(0, 2).toUpperCase()}</span>
            )}
          </span>
          <div style={{ flex: 1 }}>
            <Typography.Title level={3} style={{ margin: '0 0 8px 0', fontWeight: 600, color: '#262626' }}>
              {name}
            </Typography.Title>
            <Space split={<span style={{ color: '#d9d9d9' }}>|</span>} wrap>
              <Typography.Text type="secondary">ID {account.id}</Typography.Text>
              {account.certification_type && (
                <Tag color="success">已认证</Tag>
              )}
              <Typography.Text type="secondary">{platformLabel}</Typography.Text>
              <Typography.Text type="secondary">{account.bound_device || '—'}</Typography.Text>
            </Space>
          </div>
        </Space>

        {/* KPI 卡片 */}
        <div style={{ display: 'flex', gap: 16, marginTop: 20, flexWrap: 'wrap' }}>
          {[
            { label: '关注数', value: formatNum(account.follower_count) },
            { label: '作品数', value: String(account.works_count) },
            { label: '播放量', value: formatNum(account.views) },
            { label: '点赞数', value: formatNum(account.likes) },
            { label: '评论数', value: formatNum(account.comments) },
          ].map((k) => (
            <div
              key={k.label}
              style={{
                minWidth: 100,
                padding: '12px 16px',
                background: '#fff',
                borderRadius: 6,
                border: '1px solid #f0f0f0',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 600, color: '#262626' }}>{k.value}</div>
              <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{k.label}</div>
            </div>
          ))}
          <Button type="text" icon={<ExportOutlined />} style={{ marginLeft: 'auto' }} onClick={() => message.info('导出功能可在此接入')} />
        </div>
      </Card>

      {/* 内容表现分析 */}
      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>内容表现分析</span>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px 24px' }}>
        <Space style={{ marginBottom: 16 }} wrap>
          <Segmented
            options={CONTENT_TABS.map((t) => ({ value: t.key, label: t.label }))}
            value={contentTab}
            onChange={(v) => setContentTab(String(v))}
          />
          <Space style={{ marginLeft: 'auto' }}>
            {(['7', '30', '90'] as const).map((d) => (
              <Button key={d} type={range === d ? 'primary' : 'default'} size="small" onClick={() => setRange(d)}>
                {d}天
              </Button>
            ))}
          </Space>
        </Space>
        <div style={{ height: 280 }}>
          {hasChartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#8c8c8c" />
                <YAxis tick={{ fontSize: 12 }} stroke="#8c8c8c" />
                <Tooltip />
                <Line type="monotone" dataKey={lineKey} stroke="#1890ff" strokeWidth={2} dot={false} name={CONTENT_TABS.find((t) => t.key === contentTab)?.label} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#8c8c8c' }}>
              暂无该时段数据，可在「数据监测」中录入
            </div>
          )}
        </div>
      </Card>

      {/* 受众分析 */}
      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>受众分析</span>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>受众地区 Top 10</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart layout="vertical" data={REGION_DATA} margin={{ left: 48 }}>
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={48} tick={{ fontSize: 11 }} />
                <Bar dataKey="value" fill="#1890ff" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>年龄分布</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={AGE_DATA}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Bar dataKey="value" fill="#1890ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>性别比例</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={GENDER_DATA} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} label={({ name, value }) => `${name} ${value}%`}>
                  {GENDER_DATA.map((e, i) => (
                    <Cell key={i} fill={e.color} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>兴趣标签</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {INTEREST_TAGS.map((t) => (
                <Tag key={t} style={{ margin: 0, background: '#f5f5f5', color: '#595959', border: 'none' }}>{t}</Tag>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* 作品列表 */}
      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>作品列表</span>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px 24px' }}>
        <Table
          size="small"
          dataSource={[]}
          locale={{ emptyText: '暂无作品数据，可从分发任务或数据回收接入' }}
          columns={[
            { title: '封面', key: 'cover', width: 72, render: () => <div style={{ width: 56, height: 56, background: '#f0f0f0', borderRadius: 4 }} /> },
            { title: '标题', dataIndex: 'title', ellipsis: true },
            { title: '发布时间', dataIndex: 'publish_at', width: 160 },
            { title: '播放量', dataIndex: 'plays', width: 90, render: (v: number) => formatNum(v ?? 0) },
            { title: '点赞', dataIndex: 'likes', width: 80, render: (v: number) => formatNum(v ?? 0) },
            { title: '评论', dataIndex: 'comments', width: 80, render: (v: number) => formatNum(v ?? 0) },
            { title: '分享', dataIndex: 'shares', width: 72 },
            { title: '收藏', dataIndex: 'favorites', width: 72 },
            { title: '涨粉率', dataIndex: 'follower_rate', width: 80, render: (v: number) => (v != null ? `${v}%` : '—') },
          ]}
          pagination={false}
        />
      </Card>

      {/* 舆情分析 */}
      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>舆情分析</span>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr 240px', gap: 24 }}>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>情感分布</div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={SENTIMENT_DATA} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={2} label={({ name, value }) => `${name} ${value}%`}>
                  {SENTIMENT_DATA.map((e, i) => (
                    <Cell key={i} fill={e.color} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>关键词词云</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {KEYWORD_TAGS.map((t) => (
                <Tag key={t} style={{ margin: 0, background: '#f5f5f5', color: '#595959', border: 'none' }}>{t}</Tag>
              ))}
            </div>
          </div>
          <div>
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626' }}>热议话题</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {HOT_TOPICS.map(({ rank, topic, pct, trend }) => (
                <div key={rank} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: '#262626' }}>{rank}. {topic}</span>
                  <span style={{ color: trend === 'up' ? '#52c41a' : '#8c8c8c' }}>{pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
