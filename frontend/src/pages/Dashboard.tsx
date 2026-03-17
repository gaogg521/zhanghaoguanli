import { Card, Col, Input, Row, Select, Space, Statistic, Typography, message } from 'antd';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ChartPanel, type ChartDataItem, type ChartType } from '../components/ChartPanel';
import { Page } from '../lib/motion';

type Summary = {
  followers_new: number;
  posts_count: number;
  plays: number;
  likes: number;
  comments: number;
  shares: number;
  live_sessions: number;   // 展示为：在线观看人数
  live_sales_amount: number; // 展示为：历史总观看人数
  leads_count: number;
};

type Counts = { platforms: number; accounts: number; assets: number; drafts: number };

const TREND_METRICS = [
  { value: 'followers_new', label: '新增粉丝' },
  { value: 'posts_count', label: '作品数' },
  { value: 'plays', label: '播放量' },
  { value: 'likes', label: '点赞' },
  { value: 'comments', label: '评论' },
  { value: 'shares', label: '转发' },
  { value: 'live_sessions', label: '在线观看人数' },
  { value: 'live_sales_amount', label: '历史总观看人数' },
  { value: 'leads_count', label: '线索数' },
];

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [counts, setCounts] = useState<Counts>({ platforms: 0, accounts: 0, assets: 0, drafts: 0 });
  const [chartTrendData, setChartTrendData] = useState<ChartDataItem[]>([]);
  const [chartTrendLoading, setChartTrendLoading] = useState(false);
  const [chartType, setChartType] = useState<ChartType>('line');
  const [chartMetric, setChartMetric] = useState('plays');
  const [chartGroupBy, setChartGroupBy] = useState<'date' | 'platform'>('date');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  useEffect(() => {
    (async () => {
      const params: Record<string, string> = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const [sum, p, a, s, d] = await Promise.all([
        api.get('/dashboard/summary', { params }).catch((e: unknown) => ({ data: null, _err: e })),
        api.get('/platforms').catch(() => ({ data: [] })),
        api.get('/accounts').catch(() => ({ data: [] })),
        api.get('/assets').catch(() => ({ data: [] })),
        api.get('/drafts').catch(() => ({ data: [] })),
      ]);
      const err = (sum as { _err?: unknown })?._err;
      if (err) {
        const msg = (err as { apiMessage?: string })?.apiMessage;
        message.error(msg ? `加载概览失败: ${msg}` : '加载概览失败');
      }
      setSummary(sum?.data ?? null);
      setCounts({
        platforms: Array.isArray(p?.data) ? p.data.length : 0,
        accounts: Array.isArray(a?.data) ? a.data.length : 0,
        assets: Array.isArray(s?.data) ? s.data.length : 0,
        drafts: Array.isArray(d?.data) ? d.data.length : 0,
      });
    })();
  }, [dateFrom, dateTo]);

  useEffect(() => {
    (async () => {
      setChartTrendLoading(true);
      try {
        const params: Record<string, string> = {
          metric: chartMetric,
          group_by: chartGroupBy,
        };
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
        const res = await api.get<{ labels: string[]; values: number[] }>('/dashboard/chart/trend', { params });
        const data: ChartDataItem[] = (res.data?.labels ?? []).map((name, i) => ({
          name,
          value: res.data?.values?.[i] ?? 0,
        }));
        setChartTrendData(data);
      } catch {
        setChartTrendData([]);
      } finally {
        setChartTrendLoading(false);
      }
    })();
  }, [chartMetric, chartGroupBy, dateFrom, dateTo]);

  const statCards = [
    { title: '平台数', value: counts.platforms, delay: 0 },
    { title: '账号数', value: counts.accounts, delay: 0.05 },
    { title: '素材数', value: counts.assets, delay: 0.1 },
    { title: '稿件数', value: counts.drafts, delay: 0.15 },
  ];

  const summaryCards = summary
    ? [
        { title: '新增粉丝', value: summary.followers_new, delay: 0.2 },
        { title: '发布作品', value: summary.posts_count, delay: 0.25 },
        { title: '播放量', value: summary.plays, delay: 0.3 },
        { title: '互动(赞/评/转)', value: summary.likes + summary.comments + summary.shares, delay: 0.35 },
        { title: '在线观看人数', value: summary.live_sessions, delay: 0.4 },
        { title: '历史总观看人数', value: summary.live_sales_amount, delay: 0.45 },
        { title: '线索数', value: summary.leads_count, delay: 0.5 },
      ]
    : [];

  return (
    <Page>
      <div>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          数据大盘
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>
          打通「内容创作分发→数据回收分析→线索收集跟进→账号运营考核-数据复盘」完整运营链路，适配海内外主流新媒体平台；核心打造账号矩阵管理与内容运营管理两大模块。
        </Typography.Paragraph>

        <Row gutter={[16, 16]}>
          {statCards.map((x) => (
            <Col key={x.title} xs={24} sm={12} md={6}>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: x.delay, ease: [0.22, 1, 0.36, 1] }}
              >
                <Card style={{ borderRadius: 14 }}>
                  <Statistic title={x.title} value={x.value} />
                </Card>
              </motion.div>
            </Col>
          ))}
        </Row>

        {summaryCards.length > 0 && (
          <>
            <Typography.Title level={5} style={{ marginTop: 24 }}>
              监测汇总（所选时间范围内）
            </Typography.Title>
            <Row gutter={[16, 16]}>
              {summaryCards.map((x) => (
                <Col key={x.title} xs={24} sm={12} md={6} lg={4}>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: x.delay, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Card size="small" style={{ borderRadius: 14 }}>
                      <Statistic title={x.title} value={x.value} />
                    </Card>
                  </motion.div>
                </Col>
              ))}
            </Row>
          </>
        )}

        <Typography.Title level={5} style={{ marginTop: 24 }}>
          趋势与分布图表
        </Typography.Title>
        <ChartPanel
          title="监测数据趋势 / 分布"
          chartType={chartType}
          onChartTypeChange={setChartType}
          data={chartTrendData}
          loading={chartTrendLoading}
          height={320}
          extra={
            <Space wrap>
              <Select
                value={chartMetric}
                onChange={setChartMetric}
                options={TREND_METRICS}
                style={{ width: 130 }}
              />
              <Select
                value={chartGroupBy}
                onChange={setChartGroupBy}
                options={[
                  { value: 'date', label: '按日期' },
                  { value: 'platform', label: '按平台' },
                ]}
                style={{ width: 100 }}
              />
              <Input
                placeholder="开始日期"
                style={{ width: 118 }}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value.trim())}
              />
              <Input
                placeholder="结束日期"
                style={{ width: 118 }}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value.trim())}
              />
            </Space>
          }
        />

        <Card style={{ marginTop: 24, borderRadius: 14 }}>
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            功能入口
          </Typography.Title>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            账号矩阵管理、内容运营管理（素材/稿件/分发）、数据监测、线索收集跟进、绩效考核、角色权限、品牌竞品等见左侧菜单。
          </Typography.Paragraph>
        </Card>
      </div>
    </Page>
  );
}
