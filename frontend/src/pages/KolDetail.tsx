import { ArrowLeftOutlined, EllipsisOutlined, ExportOutlined, FallOutlined, FireOutlined, PlayCircleOutlined, ReloadOutlined, RiseOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Segmented, Space, Tag, Typography, message } from 'antd';
import type { MenuProps } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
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
  home_url?: string;
  notes?: string;
};

type MetricRow = {
  date: string;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  followers_new: number;
};

/** 频道视频（来自 GET /accounts/:id/channel_videos） */
type ChannelVideo = {
  video_id: string;
  title: string;
  thumbnail_url: string;
  published_at: string;
  view_count: number;
  url: string;
  duration?: string;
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

const INTEREST_TAGS = ['游戏', '动漫', '手游', 'RPG', 'MMO', '电竞', '休闲', '科技', '资讯', '梗', '直播', '动作'];

const SENTIMENT_DATA = [
  { name: '正面', value: 67, color: '#52c41a' },
  { name: '负面', value: 25, color: '#f5222d' },
  { name: '中性', value: 8, color: '#d9d9d9' },
];

const KEYWORD_TAGS = ['画质', '服务器', 'bug', '氪金', '更新', '好玩', '平衡', '卡顿', '匹配', '不错', '内容', '活动'];

const HOT_TOPICS = [
  { rank: 1, topic: '游戏平衡性', pct: 12.5, trend: 'up' as const },
  { rank: 2, topic: '玩家反馈', pct: 8.3, trend: 'down' as const },
  { rank: 3, topic: '新版本内容', pct: 6.7, trend: 'up' as const },
  { rank: 4, topic: '活动与福利', pct: 5.2, trend: 'up' as const },
  { rank: 5, topic: '服务器与延迟', pct: 4.1, trend: 'down' as const },
];

const RANK_STYLE: Record<number, { bg: string; color: string }> = {
  1: { bg: 'linear-gradient(135deg, #faad14 0%, #fa8c16 100%)', color: '#fff' },
  2: { bg: 'linear-gradient(135deg, #8c8c8c 0%, #595959 100%)', color: '#fff' },
  3: { bg: 'linear-gradient(135deg, #d46b08 0%, #ad4e00 100%)', color: '#fff' },
  4: { bg: '#f0f5ff', color: '#1677ff' },
  5: { bg: '#f5f5f5', color: '#595959' },
};

function getDate(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function formatPublishAt(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
  if (diff < 1) return '今天';
  if (diff === 1) return '昨天';
  if (diff < 7) return `${diff}天前`;
  if (diff < 30) return `${Math.floor(diff / 7)}周前`;
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function KolDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [metrics, setMetrics] = useState<MetricRow[]>([]);
  const [channelVideos, setChannelVideos] = useState<ChannelVideo[]>([]);
  const [videoSort, setVideoSort] = useState<'newest' | 'popular' | 'oldest'>('newest');
  const [loadingVideos, setLoadingVideos] = useState(false);
  const autoFetchedVideos = useRef(false);
  const [refreshingStats, setRefreshingStats] = useState(false);
  const [loading, setLoading] = useState(true);
  const [contentTab, setContentTab] = useState('plays');
  const [range, setRange] = useState<'7' | '30' | '90'>('30');

  const loadAccount = async () => {
    if (!id) return;
    try {
      const accRes = await api.get<Account>(`/accounts/${id}`);
      const acc = accRes.data;
      if (acc && typeof acc === 'object' && 'id' in acc) {
        setAccount(acc as Account);
      }
    } catch {
      setAccount(null);
    }
  };

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      setAccount(null);
      try {
        const [accRes, metricsRes] = await Promise.all([
          api.get<Account>(`/accounts/${id}`),
          api.get<MetricRow[]>(`/metrics`, {
            params: {
              account_id: id,
              date_from: range === '7' ? getDate(-7) : range === '90' ? getDate(-90) : getDate(-30),
              date_to: getDate(0),
            },
          }).catch(() => ({ data: [] })),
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
          message.error('该 KOL 账号不存在或已删除');
        } else if (status === 401) {
          message.error('请重新登录');
        } else {
          message.error((axErr as { apiMessage?: string }).apiMessage || '加载失败');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id, range]);

  // 进入详情页后自动拉取一次该 KOL 的视频列表（仅一次）
  useEffect(() => {
    if (!id || !account || loadingVideos || channelVideos.length > 0) return;
    if (autoFetchedVideos.current) return;
    autoFetchedVideos.current = true;
    onFetchVideos();
  }, [id, account?.id]);
  useEffect(() => {
    if (!id) autoFetchedVideos.current = false;
  }, [id]);

  const onRefreshStats = async () => {
    if (!id) return;
    setRefreshingStats(true);
    try {
      const res = await api.post<{ ok: boolean; updated: number; failed: number }>('/accounts/refresh_kol_stats', {
        account_ids: [Number(id)],
      });
      const data = res.data;
      if (data?.ok && (data.updated ?? 0) > 0) {
        message.success('已从平台拉取最新数据并更新');
        await loadAccount();
      } else if (data?.ok && data.updated === 0 && (data.failed ?? 0) > 0) {
        message.warning('该账号拉取失败或非 YouTube 账号');
      } else {
        message.info(data?.ok ? '暂无更新' : '更新失败');
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } }; apiMessage?: string };
      message.error(err.response?.data?.detail || (err as { apiMessage?: string }).apiMessage || '一键更新失败');
    } finally {
      setRefreshingStats(false);
    }
  };

  const onFetchVideos = async (forceRefresh = false) => {
    if (!id) return;
    setLoadingVideos(true);
    if (!forceRefresh) setChannelVideos([]);
    try {
      const res = await api.get<ChannelVideo[]>(`/accounts/${id}/channel_videos`, {
        params: forceRefresh ? { refresh: true } : undefined,
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setChannelVideos(list);
      if (list.length === 0) {
        message.info('当前仅支持 YouTube 频道；若未配置 API Key 或频道无视频将为空');
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } }; apiMessage?: string };
      message.error(err.response?.data?.detail || (err as { apiMessage?: string }).apiMessage || '获取视频列表失败');
    } finally {
      setLoadingVideos(false);
    }
  };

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

  const sortedVideos = useMemo(() => {
    const list = [...channelVideos];
    if (videoSort === 'newest') {
      list.sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
    } else if (videoSort === 'oldest') {
      list.sort((a, b) => (a.published_at || '').localeCompare(b.published_at || ''));
    } else {
      list.sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0));
    }
    return list;
  }, [channelVideos, videoSort]);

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
        <Typography.Text type="secondary">该 KOL 不存在或已删除，请返回列表重试。</Typography.Text>
        <div style={{ marginTop: 12 }}>
          <Button type="primary" onClick={() => navigate('/kol')}>
            返回 KOL~KOC 管理
          </Button>
        </div>
      </div>
    );
  }

  const name = account.display_name || account.handle || `ID ${account.id}`;
  const platformLabel = `P: ${account.bound_ip || '—'}`;

  return (
    <div className="account-detail-page" style={{ background: '#fff', minHeight: '100%', paddingBottom: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/kol')}
          style={{ color: '#666' }}
        >
          返回 KOL 列表
        </Button>
      </div>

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
              {account.certification_type && <Tag color="success">已认证</Tag>}
              <Typography.Text type="secondary">{platformLabel}</Typography.Text>
              <Typography.Text type="secondary">{account.bound_device || '—'}</Typography.Text>
            </Space>
          </div>
        </Space>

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
          <Space style={{ marginLeft: 'auto' }}>
            <Button
              type="primary"
              icon={<ReloadOutlined spin={refreshingStats} />}
              loading={refreshingStats}
              onClick={onRefreshStats}
            >
              一键更新
            </Button>
            {(account.home_url || (account.handle && account.handle !== '')) && (
              <Button
                type="link"
                icon={<ExportOutlined />}
                href={account.home_url || `https://www.youtube.com/${account.handle!.startsWith('UC') ? 'channel/' + account.handle : '@' + account.handle!.replace(/^@/, '')}/videos`}
                target="_blank"
                rel="noopener noreferrer"
              >
                去频道主页
              </Button>
            )}
            <Button type="text" icon={<ExportOutlined />} onClick={() => message.info('导出功能可在此接入')} />
          </Space>
        </div>
        {account.notes && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>频道简介</div>
            <Typography.Paragraph
              ellipsis={{ rows: 3, expandable: true }}
              style={{ margin: 0, fontSize: 13, color: '#595959', whiteSpace: 'pre-wrap' }}
            >
              {account.notes}
            </Typography.Paragraph>
          </div>
        )}
      </Card>

      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>兴趣标签</span>} extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>示例数据，实际需接入受众接口</Typography.Text>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'flex-start' }}>
          {INTEREST_TAGS.map((label, i) => {
            const presets = [
              { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: '#fff', font: '600', shadow: '0 2px 8px rgba(102,126,234,0.35)' },
              { bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: '#fff', font: '600', shadow: '0 2px 8px rgba(245,87,108,0.3)' },
              { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: '#fff', font: '600', shadow: '0 2px 8px rgba(79,172,254,0.35)' },
              { bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: '#0d3d2a', font: '600', shadow: '0 2px 8px rgba(56,249,215,0.3)' },
              { bg: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: '#5c3317', font: '600', shadow: '0 2px 8px rgba(250,112,154,0.3)' },
              { bg: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', color: '#2d5a4a', font: '600', shadow: '0 2px 6px rgba(168,237,234,0.4)' },
              { bg: '#2d3436', color: '#dfe6e9', font: '600', shadow: '0 2px 8px rgba(45,52,54,0.25)' },
              { bg: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)', color: '#6b3a2a', font: '600', shadow: '0 2px 6px rgba(252,182,159,0.35)' },
            ];
            const p = presets[i % presets.length];
            return (
              <span
                key={label}
                style={{
                  display: 'inline-block',
                  padding: '10px 18px',
                  borderRadius: 24,
                  background: p.bg,
                  color: p.color,
                  fontWeight: p.font as React.CSSProperties['fontWeight'],
                  fontSize: 14,
                  letterSpacing: '0.05em',
                  boxShadow: p.shadow,
                  fontFamily: '"PingFang SC", "Microsoft YaHei", sans-serif',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = p.shadow;
                }}
              >
                {label}
              </span>
            );
          })}
        </div>
      </Card>

      <Card
        size="small"
        title={<span style={{ fontWeight: 600, color: '#262626' }}>作品展示</span>}
        extra={
          <Space>
            <Button
              type="primary"
              icon={<VideoCameraOutlined />}
              loading={loadingVideos}
              onClick={() => onFetchVideos(true)}
            >
              获取视频列表
            </Button>
            {(account.home_url || account.handle) && (
              <Button
                type="link"
                href={account.home_url || `https://www.youtube.com/${account.handle!.startsWith('UC') ? 'channel/' + account.handle : '@' + account.handle!.replace(/^@/, '')}/videos`}
                target="_blank"
                rel="noopener noreferrer"
              >
                在 YouTube 查看全部
              </Button>
            )}
          </Space>
        }
        style={{ marginBottom: 20 }}
        bodyStyle={{ padding: '16px 24px' }}
      >
        {loadingVideos ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#8c8c8c' }}>正在拉取频道视频…</div>
        ) : channelVideos.length === 0 ? (
          (() => {
            const channelVideosUrl = account.home_url?.trim() || (account.handle
              ? (account.handle.trim().startsWith('UC') && account.handle.trim().length === 24
                ? `https://www.youtube.com/channel/${account.handle.trim()}/videos`
                : `https://www.youtube.com/@${account.handle.trim().replace(/^@/, '')}/videos`)
              : null);
            const PLACEHOLDER_COUNT = 8;
            return (
              <>
                <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                    暂未拉取到视频列表，请点击「获取视频列表」重试；或点击下方占位卡片前往频道观看
                  </Typography.Text>
<Button type="primary" icon={<VideoCameraOutlined />} onClick={() => onFetchVideos(true)}>
              获取视频列表
            </Button>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 24,
                  }}
                >
                  {Array.from({ length: PLACEHOLDER_COUNT }, (_, i) => (
                    <a
                      key={`ph-${i}`}
                      href={channelVideosUrl || '#'}
                      target={channelVideosUrl ? '_blank' : undefined}
                      rel={channelVideosUrl ? 'noopener noreferrer' : undefined}
                      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                      onClick={!channelVideosUrl ? (e) => e.preventDefault() : undefined}
                    >
                      <div
                        style={{
                          background: '#fff',
                          border: '1px solid #f0f0f0',
                          borderRadius: 8,
                          overflow: 'hidden',
                          transition: 'box-shadow 0.2s',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <div
                          style={{
                            aspectRatio: '16/9',
                            background: 'linear-gradient(135deg, #e8e8e8 0%, #f5f5f5 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                          }}
                        >
                          <PlayCircleOutlined style={{ fontSize: 48, color: 'rgba(0,0,0,0.25)' }} />
                        </div>
                        <div style={{ padding: '10px 12px' }}>
                          <Typography.Text ellipsis={{ rows: 2 }} style={{ fontSize: 13, color: '#8c8c8c', display: 'block' }}>
                            视频占位 · 点击跳转频道
                          </Typography.Text>
                          <Space size={8} style={{ fontSize: 12, color: '#bfbfbf', marginTop: 4 }}>
                            <span>—</span>
                            <span>—</span>
                          </Space>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </>
            );
          })()
        ) : (
          <>
            <Space style={{ marginBottom: 16 }}>
              <Segmented
                value={videoSort}
                onChange={(v) => setVideoSort(v as 'newest' | 'popular' | 'oldest')}
                options={[
                  { value: 'newest', label: '最新' },
                  { value: 'popular', label: '最热门' },
                  { value: 'oldest', label: '最早' },
                ]}
              />
            </Space>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 24,
              }}
            >
              {sortedVideos.map((v) => {
                const menuItems: MenuProps['items'] = [
                  {
                    key: 'youtube',
                    label: '在 YouTube 观看',
                    onClick: () => window.open(v.url, '_blank', 'noopener,noreferrer'),
                  },
                ];
                return (
                  <div
                    key={v.video_id}
                    style={{
                      background: '#fff',
                      border: '1px solid #f0f0f0',
                      borderRadius: 8,
                      overflow: 'hidden',
                      transition: 'box-shadow 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                    >
                      <div style={{ aspectRatio: '16/9', background: '#f5f5f5', position: 'relative' }}>
                        {v.thumbnail_url ? (
                          <img
                            src={v.thumbnail_url}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#bfbfbf' }}>
                            无封面
                          </div>
                        )}
                        {v.duration && (
                          <span
                            style={{
                              position: 'absolute',
                              right: 6,
                              bottom: 6,
                              padding: '2px 6px',
                              background: 'rgba(0,0,0,0.75)',
                              color: '#fff',
                              fontSize: 12,
                              borderRadius: 2,
                            }}
                          >
                            {v.duration}
                          </span>
                        )}
                      </div>
                    </a>
                    <div style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ flex: 1, textDecoration: 'none', color: 'inherit', minWidth: 0 }}
                        >
                          <Typography.Text
                            ellipsis={{ rows: 2 }}
                            style={{ fontSize: 13, color: '#262626', display: 'block' }}
                          >
                            {v.title || '无标题'}
                          </Typography.Text>
                        </a>
                        <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
                          <Button
                            type="text"
                            size="small"
                            icon={<EllipsisOutlined style={{ fontSize: 16 }} />}
                            style={{ padding: '0 4px', color: '#8c8c8c', flexShrink: 0 }}
                          />
                        </Dropdown>
                      </div>
                      <Space size={8} style={{ fontSize: 12, color: '#8c8c8c', marginTop: 4 }}>
                        <span>{formatNum(v.view_count)} 次观看</span>
                        <span>{formatPublishAt(v.published_at)}</span>
                      </Space>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <Card
        size="small"
        title={<span style={{ fontWeight: 600, color: '#262626' }}>内容表现分析</span>}
        extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>数据来源于「数据监测」按账号与时段汇总</Typography.Text>}
        style={{ marginBottom: 20 }}
        bodyStyle={{ padding: '16px 24px' }}
      >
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
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#8c8c8c', gap: 8 }}>
              <Typography.Text type="secondary">暂无该时段数据</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>播放量、互动量等需在「数据监测」中按账号与日期录入后在此展示</Typography.Text>
            </div>
          )}
        </div>
      </Card>

      <Card size="small" title={<span style={{ fontWeight: 600, color: '#262626' }}>舆情分析</span>} extra={<Typography.Text type="secondary" style={{ fontSize: 12 }}>示例数据，实际需接入舆情接口</Typography.Text>} style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr 280px', gap: 24 }}>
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
            <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: '#262626', display: 'flex', alignItems: 'center', gap: 6 }}>
              <FireOutlined style={{ color: '#fa8c16' }} />
              热议话题
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {HOT_TOPICS.map(({ rank, topic, pct, trend }) => {
                const style = RANK_STYLE[rank] ?? RANK_STYLE[5];
                return (
                  <div
                    key={rank}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      background: rank <= 3 ? '#fafafa' : '#fff',
                      borderRadius: 8,
                      border: '1px solid #f0f0f0',
                    }}
                  >
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 6,
                        background: style.bg,
                        color: style.color,
                        fontSize: 12,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {rank}
                    </span>
                    <span style={{ flex: 1, fontSize: 13, color: '#262626', fontWeight: 500 }}>{topic}</span>
                    <span style={{ fontSize: 13, color: trend === 'up' ? '#52c41a' : '#8c8c8c', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {trend === 'up' ? <RiseOutlined /> : <FallOutlined />}
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
