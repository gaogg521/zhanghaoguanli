import { Card, Col, Row, Statistic, Typography, message } from 'antd';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Page } from '../lib/motion';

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
    <Page>
      <div>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Dashboard
        </Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>
          内容中台 V1.1（默认模型）：平台 / 账号 / 素材 / 任务
        </Typography.Paragraph>

        <Row gutter={[16, 16]}>
          {[
            { title: '平台', value: counts.platforms, delay: 0.0 },
            { title: '账号', value: counts.accounts, delay: 0.06 },
            { title: '素材', value: counts.assets, delay: 0.12 },
            { title: '任务', value: counts.tasks, delay: 0.18 },
          ].map((x) => (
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

        <Card style={{ marginTop: 16, borderRadius: 14 }}>
          <Typography.Title level={5} style={{ marginTop: 0 }}>
            接下来建议
          </Typography.Title>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            先把“任务状态流转 + 简单报表 + 素材目录扫描导入”补齐，就能形成一个稳定的生产闭环。
          </Typography.Paragraph>
        </Card>
      </div>
    </Page>
  );
}
