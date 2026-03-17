import { type ReactNode, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Collapse,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { ArrowUpOutlined, CommentOutlined, FileTextOutlined, FireOutlined, HeartOutlined, PlusOutlined, StarOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const PLATFORM_OPTIONS = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'twitter', label: 'X (Twitter)' },
];

type ViralRow = {
  key: string;
  rank: number;
  title: string;
  author: string;
  platform: string;
  plays: string;
  likes: string;
  comments: string;
  rate: string;
  fans: string;
  videoUrl?: string;
  thumbnailUrl?: string; // YouTube 等视频缩略图，作品列展示
};

// 图二风格：橙色主调、黑底白字播放块、紫色平台标签、排名圆形、橙底白字操作按钮
const RANK_ORANGE = '#FA8C16';
const TEXT_GRAY = '#595959';
// 1-5 名各自不同底色，4、5 也保持明显可见
const RANK_BG: Record<number, { bg: string; color: string }> = {
  1: { bg: '#FA8C16', color: '#fff' },   // 橙
  2: { bg: '#FAAD14', color: '#fff' },   // 金
  3: { bg: '#FFC53D', color: '#fff' },   // 浅金/黄
  4: { bg: '#69C0FF', color: '#fff' },   // 蓝
  5: { bg: '#95DE64', color: '#fff' },   // 绿
};
const ICON_GRAY = '#BFBFBF';
const PLATFORM_PURPLE_BG = '#722ed1';
const GREEN_RATE = '#52c41a';

function buildViralColumns(onPreview: (r: ViralRow) => void): { title: string; key: string; width?: number; dataIndex?: string; fixed?: 'right'; render: (a: unknown, r: ViralRow) => ReactNode }[] {
  return [
    {
      title: '排名',
      dataIndex: 'rank',
      key: 'rank',
      width: 64,
      render: (_: unknown, r: ViralRow) => {
        const style = RANK_BG[r.rank] ?? { bg: '#d9d9d9', color: TEXT_GRAY };
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: style.bg,
              color: style.color,
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            {r.rank}
          </span>
        );
      },
    },
    {
      title: '视频',
      key: 'video',
      width: 260,
      render: (_: unknown, r: ViralRow) => (
        <Space align="center" size={12}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onPreview(r)}
            onKeyDown={(e) => e.key === 'Enter' && onPreview(r)}
            style={{
              width: 80,
              height: 45,
              borderRadius: 4,
              cursor: 'pointer',
              overflow: 'hidden',
              flexShrink: 0,
              background: r.thumbnailUrl ? 'transparent' : '#d9d9d9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {r.thumbnailUrl ? (
              <img
                src={r.thumbnailUrl}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span
                style={{
                  width: 0,
                  height: 0,
                  borderLeft: '10px solid #8c8c8c',
                  borderTop: '6px solid transparent',
                  borderBottom: '6px solid transparent',
                  marginLeft: 4,
                }}
              />
            )}
          </div>
          <span style={{ color: '#262626' }}>{r.title}</span>
        </Space>
      ),
    },
    { title: '作者', dataIndex: 'author', key: 'author', width: 100, render: (_: unknown, r: ViralRow) => <span style={{ color: TEXT_GRAY }}>{r.author}</span> },
    {
      title: '平台',
      dataIndex: 'platform',
      key: 'platform',
      width: 90,
      render: (_: unknown, r: ViralRow) => (
        <Tag style={{ background: PLATFORM_PURPLE_BG, color: '#fff', border: 'none', margin: 0 }}>{r.platform}</Tag>
      ),
    },
    { title: '播放量', dataIndex: 'plays', key: 'plays', width: 88, render: (_: unknown, r: ViralRow) => <span style={{ color: '#262626' }}>{r.plays}</span> },
    {
      title: '点赞',
      key: 'likes',
      width: 88,
      render: (_: unknown, r: ViralRow) => (
        <Space align="center" size={4}>
          <HeartOutlined style={{ color: ICON_GRAY, fontSize: 14 }} />
          <span style={{ color: '#262626' }}>{r.likes}</span>
        </Space>
      ),
    },
    {
      title: '评论',
      key: 'comments',
      width: 88,
      render: (_: unknown, r: ViralRow) => (
        <Space align="center" size={4}>
          <CommentOutlined style={{ color: ICON_GRAY, fontSize: 14 }} />
          <span style={{ color: '#262626' }}>{r.comments}</span>
        </Space>
      ),
    },
    {
      title: '互动率',
      dataIndex: 'rate',
      key: 'rate',
      width: 88,
      render: (_: unknown, r: ViralRow) => <span style={{ color: GREEN_RATE, fontWeight: 500 }}>{r.rate}</span>,
    },
    {
      title: '涨粉',
      key: 'fans',
      width: 88,
      render: (_: unknown, r: ViralRow) => (
        <Space align="center" size={4}>
          <ArrowUpOutlined style={{ color: ICON_GRAY, fontSize: 12 }} />
          <span style={{ color: RANK_ORANGE }}>{r.fans}</span>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right' as const,
      render: () => (
        <Button
          type="primary"
          size="small"
          style={{ background: RANK_ORANGE, borderColor: RANK_ORANGE, color: '#fff', borderRadius: 4 }}
        >
          分析内容
        </Button>
      ),
    },
  ];
}

const VIRAL_DATA: ViralRow[] = [
  { key: '1', rank: 1, title: 'Get ready with me - morning routine', author: '@LifestyleCreator', platform: 'TikTok', plays: '2.5M', likes: '185K', comments: '8.2K', rate: '8.2%', fans: '+5.2K', videoUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw' },
  { key: '2', rank: 2, title: 'iPhone 16 unboxing & first look', author: '@TechReview', platform: 'YouTube', plays: '1.8M', likes: '120K', comments: '6.1K', rate: '7.8%', fans: '+3.8K', videoUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw' },
  { key: '3', rank: 3, title: 'Day in my life in NYC', author: '@TravelVlog', platform: 'YouTube', plays: '1.2M', likes: '95K', comments: '4.5K', rate: '8.8%', fans: '+2.9K', videoUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw' },
  { key: '4', rank: 4, title: 'Viral challenge try', author: '@DailyCreator', platform: 'TikTok', plays: '980K', likes: '72K', comments: '3.2K', rate: '7.3%', fans: '+2.1K' },
  { key: '5', rank: 5, title: 'OOTD & outfit ideas', author: '@FashionFeed', platform: 'Instagram', plays: '850K', likes: '68K', comments: '2.8K', rate: '8.0%', fans: '+1.8K' },
];

// 原图风格：中文脚本模板（抽卡欧皇、Boss挑战、角色测评、搞笑演绎）
const SCRIPT_CARDS = [
  { title: '抽卡欧皇脚本', type: '反转类', platforms: 'TikTok, YouTube', steps: ['开场悬念', '过程紧张', '结果惊喜', '互动引导'], playRange: '80K-150K', rateRange: '8-10%', potential: '高', potentialColor: 'success' as const },
  { title: 'Boss挑战脚本', type: '挑战类', platforms: 'TikTok, YouTube, Instagram', steps: ['挑战宣言', '技巧展示', '最终击败', '挑战观众'], playRange: '50K-120K', rateRange: '9-12%', potential: '中高', potentialColor: 'processing' as const },
  { title: '角色测评脚本', type: '测评类', platforms: 'YouTube, TikTok', steps: ['惊人数据', '技能展示', '实战验证', '总结建议'], playRange: '40K-100K', rateRange: '7-9%', potential: '中', potentialColor: 'warning' as const },
  { title: '搞笑演绎脚本', type: '搞笑类', platforms: 'TikTok, Instagram', steps: ['日常场景', '游戏元素', '搞笑对比', '结尾彩蛋'], playRange: '60K-130K', rateRange: '10-13%', potential: '高', potentialColor: 'success' as const },
];

const SCRIPT_LIB_COLUMNS = [
  {
    title: '脚本名称',
    dataIndex: 'name',
    key: 'name',
    render: (name: string) => (
      <Space>
        <FileTextOutlined />
        <span>{name}</span>
      </Space>
    ),
  },
  { title: '类型', dataIndex: 'type', key: 'type', render: (t: string) => <Tag color="blue">{t}</Tag> },
  { title: '适用平台', dataIndex: 'platforms', key: 'platforms' },
  { title: '保存日期', dataIndex: 'date', key: 'date' },
  {
    title: '操作',
    key: 'action',
    render: () => (
      <Space>
        <Button type="link" size="small" style={{ padding: 0 }}>查看</Button>
        <Button type="link" size="small" style={{ padding: 0 }}>编辑</Button>
      </Space>
    ),
  },
];

const SCRIPT_LIB_DATA = [
  { key: '1', name: 'Boss挑战脚本', type: '挑战类', platforms: 'TikTok, YouTube', date: '2026-03-10' },
  { key: '2', name: '新手教程脚本', type: '教学类', platforms: 'YouTube', date: '2026-03-08' },
  { key: '3', name: 'PvP技巧脚本', type: '攻略类', platforms: 'TikTok', date: '2026-03-05' },
];

type ViralData = {
  viralWorks: ViralRow[];
  scriptCards: { title: string; type: string; platforms: string; steps: string[]; playRange: string; rateRange: string; potential: string; potentialColor: string }[];
  scriptLib: { key: string; name: string; type: string; platforms: string; date: string }[];
};

function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  // 已是 embed 或可直用的地址
  if (url.includes('/embed/') || url.endsWith('.mp4') || url.endsWith('.webm')) return url;
  // YouTube 短链或 watch
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return url;
}

export default function SocialViral() {
  const navigate = useNavigate();
  const [previewRecord, setPreviewRecord] = useState<ViralRow | null>(null);
  const [data, setData] = useState<ViralData>({ viralWorks: VIRAL_DATA, scriptCards: SCRIPT_CARDS, scriptLib: SCRIPT_LIB_DATA });
  const viralColumns = buildViralColumns((r) => setPreviewRecord(r));

  // 作品榜单数据源：GET /social/viral 的 viralWorks；后端优先从 KOL 频道视频缓存 channel_videos_cache 聚合（与 KOL 管理同源），无缓存时用 viral_works 表
  useEffect(() => {
    api.get<ViralData>('/social/viral').then((res) => {
      if (res.data && Array.isArray(res.data.viralWorks)) {
        setData({
          viralWorks: res.data.viralWorks as ViralRow[],
          scriptCards: res.data.scriptCards ?? SCRIPT_CARDS,
          scriptLib: res.data.scriptLib ?? SCRIPT_LIB_DATA,
        });
      }
    }).catch(() => {});
  }, []);

  return (
    <div className="page-responsive social-viral">
      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>社媒分析平台</Typography.Title>
        <Tabs
          activeKey="viral"
          items={[
            { key: 'hotspots', label: '社媒热点分析' },
            { key: 'viral', label: '爆款作品分析' },
          ]}
          onChange={(k) => k === 'hotspots' && navigate('/social/hotspots')}
        />
        <Typography.Text type="secondary" style={{ marginLeft: 'auto' }}>Social Media Intelligence</Typography.Text>
      </div>

      <Collapse
        defaultActiveKey={['filter']}
        items={[
          {
            key: 'filter',
            label: '筛选条件',
            children: (
              <Row gutter={[16, 12]}>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text type="secondary">平台</Typography.Text>
                  <Select options={PLATFORM_OPTIONS} defaultValue="tiktok" style={{ width: '100%' }} />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text type="secondary">地区</Typography.Text>
                  <Select options={[{ value: 'global', label: '全球' }]} defaultValue="global" style={{ width: '100%' }} />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text type="secondary">时间范围</Typography.Text>
                  <Select options={[{ value: '7', label: '7天' }, { value: '30', label: '30天' }]} defaultValue="7" style={{ width: '100%' }} />
                </Col>
                <Col xs={24} sm={12} md={6}>
                  <Typography.Text type="secondary">视频类型</Typography.Text>
                  <Select options={[{ value: 'all', label: '全部' }]} defaultValue="all" style={{ width: '100%' }} />
                </Col>
              </Row>
            ),
          },
        ]}
      />

      <Alert
        message={<span style={{ color: RANK_ORANGE, fontWeight: 600 }}>爆款标准</span>}
        description="以下视频按播放量TOP筛选，这些内容在短时间内获得了极高的关注度和互动量，适合深度分析和学习。"
        showIcon
        icon={<FireOutlined style={{ color: RANK_ORANGE }} />}
        className="viral-alert-ref"
        style={{ marginTop: 16, marginBottom: 16 }}
      />

      <Space wrap style={{ marginBottom: 16 }}>
        <Segmented
          options={[
            { value: 'plays', label: '播放量TOP' },
            { value: 'rate', label: '互动率TOP' },
            { value: 'fans', label: '涨粉TOP' },
          ]}
          defaultValue="plays"
          className="viral-sort-segmented"
        />
      </Space>

      <Card size="small" title="爆款作品榜单" style={{ marginBottom: 24 }}>
        <div className="viral-table-ref" style={{ overflowX: 'auto' }}>
          <Table
            size="small"
            columns={viralColumns}
            dataSource={data.viralWorks}
            pagination={false}
            scroll={{ x: 900 }}
          />
        </div>
      </Card>

      <Modal
        title={previewRecord ? previewRecord.title : '视频预览'}
        open={!!previewRecord}
        onCancel={() => setPreviewRecord(null)}
        footer={null}
        width={720}
        destroyOnClose
      >
        {previewRecord && (
          <div style={{ padding: '8px 0' }}>
            {previewRecord.videoUrl ? (
              (() => {
                const embed = getEmbedUrl(previewRecord.videoUrl);
                const isEmbed = embed && (embed.includes('/embed/') || embed.includes('youtube.com'));
                if (isEmbed) {
                  return (
                    <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden' }}>
                      <iframe
                        title={previewRecord.title}
                        src={embed}
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  );
                }
                if (embed && (embed.endsWith('.mp4') || embed.endsWith('.webm'))) {
                  return (
                    <video controls style={{ width: '100%' }} src={embed}>
                      您的浏览器不支持视频预览
                    </video>
                  );
                }
                return (
                  <iframe title={previewRecord.title} src={embed!} style={{ width: '100%', height: 400, border: 0 }} />
                );
              })()
            ) : (
              <div style={{ textAlign: 'center', padding: 48, color: '#8c8c8c' }}>
                暂无预览地址，请配置该视频的 videoUrl 后即可在此预览。
              </div>
            )}
          </div>
        )}
      </Modal>

      <Card
        size="small"
        title={
          <Space>
            <StarOutlined />
            <span>AI脚本生成</span>
          </Space>
        }
        extra={<Button type="primary" icon={<PlusOutlined />}>生成新脚本</Button>}
        style={{ marginBottom: 24 }}
      >
        <Row gutter={[16, 16]}>
          {data.scriptCards.map((s) => (
            <Col xs={24} sm={24} md={12} key={s.title}>
              <Card size="small" type="inner">
                <Typography.Text strong>{s.title}</Typography.Text>
                <Tag color="blue" style={{ marginLeft: 8 }}>{s.type}</Tag>
                <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>适用：{s.platforms}</div>
                <div style={{ marginTop: 4, fontSize: 12 }}>脚本结构：{s.steps.join(' · ')}</div>
                <div style={{ marginTop: 4, fontSize: 12 }}>预估播放 {s.playRange} · 互动率 {s.rateRange}</div>
                <div style={{ marginTop: 4 }}>爆款潜力：{s.potentialColor === 'processing' ? <span style={{ color: '#1890ff' }}>{s.potential}</span> : <Typography.Text type={s.potentialColor as 'success' | 'warning'}>{s.potential}</Typography.Text>}</div>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>

      <Card
        size="small"
        title={
          <Space>
            <FileTextOutlined />
            <span>脚本库</span>
          </Space>
        }
      >
        <div style={{ overflowX: 'auto' }}>
          <Table
            size="small"
            columns={SCRIPT_LIB_COLUMNS}
            dataSource={data.scriptLib}
            pagination={false}
            scroll={{ x: 600 }}
          />
        </div>
      </Card>
    </div>
  );
}
