import { Button, Card, Input, Space, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Page } from '../lib/motion';

type DistTask = {
  id: number;
  draft_id: number;
  platform_id: number;
  account_id: number;
  scheduled_at: string;
  status: string;
  error_message: string;
};

type Platform = { id: number; key: string; name: string };
type Account = { id: number; handle: string; platform_id: number };

type Draft = { id: number; title: string };

export default function DistributionTasks() {
  const [rows, setRows] = useState<DistTask[]>([]);
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [t, p, a, d] = await Promise.all([
        api.get('/distribution_tasks'),
        api.get('/platforms'),
        api.get('/accounts'),
        api.get('/drafts'),
      ]);
      setRows(t.data);
      setPlatforms(p.data);
      setAccounts(a.data);
      setDrafts(d.data);
    } catch {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const nameOfPlatform = (id: number) => platforms.find((x) => x.id === id)?.name || String(id);
  const nameOfAccount = (id: number) => {
    const acc = accounts.find((x) => x.id === id);
    if (!acc) return String(id);
    return `${nameOfPlatform(acc.platform_id)} ${acc.handle}`;
  };
  const nameOfDraft = (id: number) => drafts.find((x) => x.id === id)?.title || String(id);

  const statusTag = (s: string) => {
    const color = s === 'published' ? 'green' : s === 'failed' ? 'red' : s === 'sent' ? 'blue' : 'default';
    return <Tag color={color}>{s}</Tag>;
  };

  const patch = async (id: number, body: Partial<DistTask>) => {
    await api.patch(`/distribution_tasks/${id}`, body);
    load();
  };

  return (
    <Page>
      <Card>
        <Typography.Title level={4}>分发任务</Typography.Title>

        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 80 },
            { title: '稿件', dataIndex: 'draft_id', render: (v) => nameOfDraft(v) },
            { title: '平台', dataIndex: 'platform_id', render: (v) => nameOfPlatform(v), width: 120 },
            { title: '账号', dataIndex: 'account_id', render: (v) => nameOfAccount(v) },
            { title: '状态', dataIndex: 'status', render: (v) => statusTag(v), width: 120 },
            {
              title: '计划时间',
              dataIndex: 'scheduled_at',
              render: (v, r) => (
                <Space>
                  <Input
                    defaultValue={v}
                    placeholder="RFC3339"
                    style={{ width: 220 }}
                    onBlur={(e) => patch(r.id, { scheduled_at: e.target.value })}
                  />
                </Space>
              ),
            },
            {
              title: '操作',
              render: (_, r) => (
                <Space>
                  <Button onClick={() => patch(r.id, { status: 'sent' })}>标记已发送</Button>
                  <Button type="primary" onClick={() => patch(r.id, { status: 'published' })}>标记已发布</Button>
                  <Button danger onClick={() => patch(r.id, { status: 'failed' })}>标记失败</Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </Page>
  );
}
