import { Card, Typography } from 'antd';

export default function Dashboard() {
  return (
    <Card>
      <Typography.Title level={4}>Dashboard</Typography.Title>
      <Typography.Paragraph>
        这里是管理后台骨架。下一步会加：平台/账号/素材/选题/稿件/发布任务/报表。
      </Typography.Paragraph>
    </Card>
  );
}
