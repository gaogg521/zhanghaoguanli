import { Button, Card, Form, Input, Typography, message } from 'antd';
import { motion } from 'framer-motion';
import AnimatedBackground from '../components/AnimatedBackground';
import { api } from '../lib/api';

export default function Login() {
  const [form] = Form.useForm();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      const res = await api.post('/auth/login', values);
      localStorage.setItem('access_token', res.data.access_token);
      message.success('登录成功');
      window.location.href = '/';
    } catch {
      message.error('登录失败');
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background: 'linear-gradient(180deg, #070A19 0%, #0B1026 100%)',
      }}
    >
      <AnimatedBackground />
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%',
          maxWidth: 980,
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr',
          gap: 24,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div style={{ color: 'white', padding: 12 }}>
          <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 0.3 }}>ContentHub</div>
          <div style={{ marginTop: 10, color: 'rgba(255,255,255,0.75)', lineHeight: 1.7 }}>
            多平台内容中台（V1.1）
            <br />
            账号 / 素材 / 任务 / 报表（逐步补齐）
          </div>
          <div
            style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 14,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <div style={{ fontWeight: 700 }}>默认账号</div>
            <div style={{ color: 'rgba(255,255,255,0.75)', marginTop: 6 }}>admin@example.com / admin123</div>
          </div>
        </div>

        <Card
          style={{
            width: '100%',
            borderRadius: 16,
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'rgba(255,255,255,0.92)',
          }}
        >
          <Typography.Title level={4} style={{ marginBottom: 4 }}>
            登录
          </Typography.Title>
          <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
            欢迎回来。使用你的账号进入管理后台。
          </Typography.Paragraph>

          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item name="email" label="邮箱" rules={[{ required: true }]}>
              <Input placeholder="admin@example.com" size="large" />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true }]}>
              <Input.Password placeholder="admin123" size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block size="large">
              进入控制台
            </Button>
          </Form>
        </Card>
      </motion.div>
    </div>
  );
}
