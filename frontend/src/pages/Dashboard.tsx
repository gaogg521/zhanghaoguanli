import { Card, Col, Row, Statistic, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Counts = {
  platforms: number;
  accounts: number;
  assets: number;
  tasks: number;
};

export default function Dashboard() {
  const [counts, setCounts] = useState<Counts>({ platforms: 0, accounts: 0, assets: 0, tasks: 0 });

  useEffect(() => {
    (async () => {
      try {
        const [p, a, s, t] = await Promise.all([
          api.get('/platforms'),
          api.get('/accounts'),
          api.get('/assets'),
          api.get('/tasks'),
        ]);
        setCounts({ platforms: p.data.length, accounts: a.data.length, assets: s.data.length, tasks: t.data.length });
      } catch {
        message.error('加载概览失败');
      }
    })();
  }, []);

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Dashboard
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>
        内容中台 V1.1（默认模型）：平台 / 账号 / 素材 / 任务
      </Typography.Paragraph>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="平台" value={counts.platforms} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="账号" value={counts.accounts} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="素材" value={counts.assets} />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="任务" value={counts.tasks} />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginTop: 16, borderRadius: 14 }}>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          接下来建议
        </Typography.Title>
        <Typography.Paragraph style={{ marginBottom: 0 }}>
          先把“任务状态流转 + 简单报表 + 素材目录扫描导入”补齐，就能形成一个稳定的生产闭环。
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
