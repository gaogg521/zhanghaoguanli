import { Card, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Brands() {
  const [overview, setOverview] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    api
      .get('/brands/overview')
      .then((r) => setOverview(r.data))
      .catch(() => setOverview(null));
  }, []);

  return (
    <Card>
      <Typography.Title level={4}>品牌与竞品</Typography.Title>
      <Typography.Paragraph type="secondary">
        品牌营销总览、达人投放、竞品监测（骨架，后续对接数据源）。
      </Typography.Paragraph>
      {overview && (
        <Typography.Paragraph>
          话题数: {overview.topics_count} | 账号数: {overview.accounts_count} | 作品数: {overview.posts_count} |
          在线观看人数: {overview.live_sessions} | 曝光: {overview.exposure} | 历史总观看人数: {overview.sales}
        </Typography.Paragraph>
      )}
    </Card>
  );
}
