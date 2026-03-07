import { Button, Card, Form, Input, Typography, message } from 'antd';
import { api } from '../lib/api';

export default function Login() {
  const [form] = Form.useForm();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      const res = await api.post('/auth/login', values);
      localStorage.setItem('access_token', res.data.access_token);
      message.success('登录成功');
      window.location.href = '/';
    } catch (e: any) {
      message.error(e?.response?.data?.detail || '登录失败');
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}>
      <Card style={{ width: 360 }}>
        <Typography.Title level={4}>ContentHub 登录</Typography.Title>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="email" label="邮箱" rules={[{ required: true }]}>
            <Input placeholder="admin@example.com" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true }]}>
            <Input.Password placeholder="admin123" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            登录
          </Button>
        </Form>
        <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
          默认账号：admin@example.com / admin123（用脚本创建）
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
