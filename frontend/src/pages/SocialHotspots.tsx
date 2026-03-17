import {
  Card,
  Col,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Typography,
} from 'antd';
import { Bar, BarChart, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const PLATFORMS = [
  { key: 'all', label: '全部平台', count: 15820 },
  { key: 'youtube', label: 'YouTube', count: 5200 },
  { key: 'tiktok', label: 'TikTok', count: 4800 },
  { key: 'facebook', label: 'Facebook', count: 2100 },
  { key: 'instagram', label: 'Instagram', count: 2320 },
  { key: 'twitter', label: 'X (Twitter)', count: 1400 },
];

const TREND_DATA = [
  { date: '1.1', works: 320, plays: 52000, interact: 8200, fans: 1200 },
  { date: '1.2', works: 380, plays: 61000, interact: 9500, fans: 1400 },
  { date: '1.3', works: 410, plays: 72000, interact: 11200, fans: 1800 },
  { date: '1.4', works: 390, plays: 68000, interact: 10500, fans: 1600 },
  { date: '1.5', works: 450, plays: 85000, interact: 13200, fans: 2100 },
  { date: '1.6', works: 500, plays: 92000, interact: 14800, fans: 2400 },
];

const HOT_TOPICS = [
  { name: '#ViralChallenge', value: 28500, trend: 'up' },
  { name: '#TechReview', value: 16200, trend: 'up' },
  { name: '#TravelVlog', value: 13400, trend: 'down' },
  { name: '#DIY', value: 11800, trend: 'up' },
  { name: '#Unboxing', value: 9200, trend: 'up' },
];

const HOT_BGM = [
  { name: 'Viral Sound #1', value: 5200, trend: 'up' },
  { name: 'Trending Audio', value: 4100, trend: 'down' },
  { name: 'Popular Track', value: 3800, trend: 'up' },
];

const HOT_TYPES = [
  { name: 'Lifestyle', value: 28 },
  { name: 'Entertainment', value: 22 },
  { name: 'Tech', value: 18 },
  { name: 'Fashion', value: 14 },
  { name: 'Tutorial', value: 18 },
];

const RANK_COLUMNS = [
  { title: '序号', dataIndex: 'rank', key: 'rank', width: 64 },
  {
    title: '作品',
    key: 'content',
    width: 220,
    render: (_: unknown, r: { title: string; tag: string }) => (
      <Space>
        <div style={{ width: 64, height: 36, background: '#f0f0f0', borderRadius: 4 }} />
        <div>
          <div style={{ fontWeight: 500 }}>{r.title}</div>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{r.tag}</Typography.Text>
        </div>
      </Space>
    ),
  },
  { title: '播放量', dataIndex: 'plays', key: 'plays', width: 90 },
  { title: '互动量', dataIndex: 'interact', key: 'interact', width: 90 },
  { title: '评论', dataIndex: 'comments', key: 'comments', width: 80 },
  { title: '点赞', dataIndex: 'likes', key: 'likes', width: 80 },
  { title: '分享', dataIndex: 'shares', key: 'shares', width: 72 },
  { title: '收藏', dataIndex: 'fav', key: 'fav', width: 72 },
  {
    title: '操作',
    key: 'action',
    width: 100,
    render: () => <a>查看详情</a>,
  },
];

const RANK_DATA = [
  { key: '1', rank: 1, title: 'Get ready with me - morning routine', tag: 'Lifestyle', plays: '2.5M', interact: '185K', comments: '28K', likes: '156K', shares: '12K', fav: '89K' },
  { key: '2', rank: 2, title: 'iPhone 16 unboxing & first impressions', tag: 'Tech', plays: '1.8M', interact: '120K', comments: '18K', likes: '98K', shares: '8.2K', fav: '52K' },
  { key: '3', rank: 3, title: 'Day in my life in NYC', tag: 'Vlog', plays: '1.2M', interact: '85K', comments: '12K', likes: '72K', shares: '5.1K', fav: '38K' },
];

type HotspotsData = {
  platforms: { key: string; label: string; count: number }[];
  trend: { date: string; works: number; plays: number; interact: number; fans: number }[];
  summary: { title: string; value: string; change: string; up: boolean }[];
  topics: { name: string; value: number; trend: string }[];
  bgm: { name: string; value: number; trend: string }[];
  contentTypes: { name: string; value: number }[];
  rank: { key: string; rank: number; title: string; tag: string; plays: string; interact: string; comments: string; likes: string; shares: string; fav: string }[];
};

const DEFAULT_HOTSPOTS: HotspotsData = {
  platforms: PLATFORMS,
  trend: TREND_DATA,
  summary: [
    { title: '作品总数', value: '1.23万', change: '1.23%', up: true },
    { title: '互动总量', value: '8.56万', change: '2.1%', up: true },
    { title: '总播放量', value: '256万', change: '-0.5%', up: false },
    { title: '总涨粉量', value: '1.82万', change: '3.2%', up: true },
  ],
  topics: HOT_TOPICS,
  bgm: HOT_BGM,
  contentTypes: HOT_TYPES,
  rank: RANK_DATA,
};

export default function SocialHotspots() {
  const navigate = useNavigate();
  const [platform, setPlatform] = useState('all');
  const [dateRange, setDateRange] = useState('7');
  const [rankTab, setRankTab] = useState('works');
  const [data, setData] = useState<HotspotsData>(DEFAULT_HOTSPOTS);

  useEffect(() => {
    api.get<HotspotsData>('/social/hotspots').then((res) => {
      if (res.data && Array.isArray(res.data.platforms)) {
        setData({
          platforms: res.data.platforms,
          trend: res.data.trend ?? DEFAULT_HOTSPOTS.trend,
          summary: res.data.summary ?? DEFAULT_HOTSPOTS.summary,
          topics: res.data.topics ?? DEFAULT_HOTSPOTS.topics,
          bgm: res.data.bgm ?? DEFAULT_HOTSPOTS.bgm,
          contentTypes: res.data.contentTypes ?? DEFAULT_HOTSPOTS.contentTypes,
          rank: res.data.rank ?? DEFAULT_HOTSPOTS.rank,
        });
      }
    }).catch(() => {});
  }, []);

  const trendChartData = useMemo(() => data.trend, [data.trend]);

  return (
    <div className="page-responsive social-hotspots">
      <div style={{ marginBottom: 16 }}>
        <Tabs
          activeKey="hotspots"
          items={[
            { key: 'hotspots', label: '社媒热点分析' },
            { key: 'viral', label: '爆款作品分析' },
          ]}
          onChange={(k) => k === 'viral' && navigate('/social/viral')}
        />
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={6}>
          <Select
            value={dateRange}
            onChange={setDateRange}
            style={{ width: '100%' }}
            options={[
              { value: '7', label: '近7天' },
              { value: '30', label: '近30天' },
              { value: '90', label: '近90天' },
            ]}
          />
        </Col>
        <Col xs={24} sm={12} md={18}>
          <Space wrap>
            <Typography.Text type="secondary">平台：</Typography.Text>
            {data.platforms.map((p) => (
              <a
                key={p.key}
                onClick={() => setPlatform(p.key)}
                style={{
                  fontWeight: platform === p.key ? 600 : 400,
                  color: platform === p.key ? '#1890ff' : '#666',
                }}
              >
                {p.label} {p.count}
              </a>
            ))}
          </Space>
        </Col>
      </Row>

      {/* 数据总览 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {data.summary.map((s) => (
          <Col xs={12} sm={12} md={6} key={s.title}>
            <Card size="small">
              <Statistic
                title={s.title}
                value={s.value}
                suffix={<span style={{ fontSize: 12, color: s.up ? '#52c41a' : '#ff4d4f' }}>环比昨日 {s.change}</span>}
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* 趋势分析 */}
      <Card size="small" title="趋势分析" style={{ marginBottom: 24 }}>
        <div style={{ width: '100%', minHeight: 260 }}>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendChartData}>
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="works" stroke="#1890ff" name="作品总数" />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={12} sm={6}><Typography.Text type="secondary">作品总数</Typography.Text> 500</Col>
          <Col xs={12} sm={6}><Typography.Text type="secondary">播放总量</Typography.Text> 92,000</Col>
          <Col xs={12} sm={6}><Typography.Text type="secondary">互动总量</Typography.Text> 14,800</Col>
          <Col xs={12} sm={6}><Typography.Text type="secondary">总涨粉量</Typography.Text> 2,400</Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card size="small" title="热门话题">
            {data.topics.map((t, i) => (
              <div key={t.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>{i + 1}. {t.name}</span>
                <span style={{ color: t.trend === 'up' ? '#52c41a' : '#ff4d4f' }}>{t.value} {t.trend === 'up' ? '↑' : '↓'}</span>
              </div>
            ))}
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="热门BGM">
            {data.bgm.map((t, i) => (
              <div key={t.name} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span>{i + 1}. {t.name}</span>
                <span style={{ color: t.trend === 'up' ? '#52c41a' : '#ff4d4f' }}>{t.value} {t.trend === 'up' ? '↑' : '↓'}</span>
              </div>
            ))}
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="热门类型">
            <div style={{ width: '100%', minHeight: 180 }}>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart layout="vertical" data={data.contentTypes} margin={{ left: 40 }}>
                  <XAxis type="number" unit="%" domain={[0, 40]} />
                  <YAxis type="category" dataKey="name" width={40} />
                  <Bar dataKey="value" fill="#1890ff" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 作品榜单 */}
      <Card
        size="small"
        title="作品榜单"
        style={{ marginTop: 24 }}
        extra={
          <Space wrap>
            <Segmented
              value={rankTab}
              onChange={(v) => setRankTab(String(v))}
              options={[
                { value: 'works', label: '作品' },
                { value: 'comments', label: '评论' },
                { value: 'likes', label: '点赞' },
                { value: 'shares', label: '分享' },
                { value: 'fav', label: '收藏' },
                { value: 'new', label: '新发' },
                { value: 'convert', label: '转化' },
              ]}
            />
            <a>生成报告</a>
            <a>导出数据</a>
          </Space>
        }
      >
        <div style={{ overflowX: 'auto' }}>
          <Table
            size="small"
            columns={RANK_COLUMNS}
            dataSource={data.rank}
            pagination={false}
            scroll={{ x: 800 }}
          />
        </div>
      </Card>

      <Card size="small" title="竞品分析" style={{ marginTop: 24 }}>
        <Tabs
          items={[
            { key: 'works', label: '作品分析' },
            { key: 'comments', label: '评论分析' },
            { key: 'fans', label: '涨粉分析' },
            { key: 'likes', label: '点赞分析' },
          ]}
        />
        <Row gutter={16} style={{ marginTop: 16 }}>
          {['作品总数', '互动总量', '播放量', '涨粉量'].map((title) => (
            <Col xs={12} sm={6} key={title}>
              <Card size="small">
                <Statistic title={title} value={12340} />
                <Space style={{ marginTop: 8 }}>
                  <a>添加</a>
                  <a>查看</a>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>

      <div style={{ marginTop: 24, fontSize: 12, color: '#8c8c8c' }}>
        数据来源：YouTube / TikTok / Facebook / Instagram 等海外社媒公开数据 · 数据存在延迟 · 每日更新
      </div>
    </div>
  );
}
