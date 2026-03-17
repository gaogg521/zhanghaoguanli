import { Button, Card, ConfigProvider, Form, Input, message } from 'antd';
import { motion } from 'framer-motion';
import AnimatedBackground from '../components/AnimatedBackground';
import { api } from '../lib/api';

const FONT_FAMILY = '"Plus Jakarta Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const ACCENT = 'rgba(109,94,243,0.95)';
const ACCENT_SOFT = 'rgba(109,94,243,0.15)';

export default function Login() {
  const [form] = Form.useForm();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      const res = await api.post('/auth/login', values);
      localStorage.setItem('access_token', res.data.access_token);
      try {
        const me = await api.get('/auth/me');
        localStorage.setItem('user_permissions', JSON.stringify(me.data?.permissions ?? []));
        localStorage.setItem('user_role', me.data?.role ?? '');
      } catch {
        localStorage.setItem('user_permissions', '[]');
      }
      message.success('登录成功');
      window.location.href = '/';
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      if (msg) message.error(msg);
      else if ((e as { message?: string })?.message?.includes('Network')) message.error('无法连接后端，请确认已启动后端服务（端口 8000）');
      else message.error('登录失败');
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
        background: 'linear-gradient(165deg, #070A19 0%, #0B0F24 45%, #0D1228 100%)',
        fontFamily: FONT_FAMILY,
      }}
    >
      <AnimatedBackground />
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: '100%',
          maxWidth: 920,
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: 32,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* 左侧：品牌与介绍 */}
        <div style={{ color: '#fff', padding: '8px 8px 8px 0' }}>
          <h1
            style={{
              margin: 0,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              lineHeight: 1.3,
              color: '#fff',
              fontFamily: FONT_FAMILY,
            }}
          >
            多平台的账户和内容管理系统
          </h1>
          <div
            style={{
              width: 48,
              height: 4,
              marginTop: 14,
              borderRadius: 2,
              background: `linear-gradient(90deg, ${ACCENT}, rgba(168,85,247,0.8))`,
            }}
          />
          <p
            style={{
              marginTop: 20,
              fontSize: 14,
              lineHeight: 1.85,
              color: 'rgba(255,255,255,0.78)',
              maxWidth: 420,
              fontWeight: 400,
              fontFamily: FONT_FAMILY,
            }}
          >
            打通「内容创作分发→数据回收分析→线索收集跟进→账号运营考核-数据复盘」完整运营链路，适配海内外主流新媒体平台；核心打造账号矩阵管理与内容运营管理两大模块。
          </p>
          <div
            style={{
              marginTop: 28,
              padding: '16px 18px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderLeft: `3px solid ${ACCENT}`,
              backdropFilter: 'blur(12px)',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              默认账号
            </div>
            <div style={{ marginTop: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)', fontFamily: 'ui-monospace, monospace' }}>
              admin@example.com / admin123
            </div>
          </div>
        </div>

        {/* 右侧：登录卡片 */}
        <ConfigProvider theme={{ token: { colorPrimary: '#6D5EF3', borderRadius: 12 } }}>
        <Card
          style={{
            width: '100%',
            borderRadius: 20,
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'rgba(255,255,255,0.97)',
            boxShadow: '0 24px 48px rgba(0,0,0,0.2), 0 0 0 1px rgba(109,94,243,0.06)',
          }}
          styles={{ body: { padding: '32px 28px' } }}
        >
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#0B0F24', fontFamily: FONT_FAMILY }}>
              登录
            </h2>
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'rgba(11,15,36,0.55)', fontFamily: FONT_FAMILY }}>
              使用账号进入管理后台
            </p>
          </div>

          <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false}>
            <Form.Item name="email" label="邮箱" rules={[{ required: true }]} style={{ fontFamily: FONT_FAMILY }}>
              <Input
                placeholder="admin@example.com"
                size="large"
                style={{
                  borderRadius: 12,
                  fontFamily: FONT_FAMILY,
                }}
              />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true }]} style={{ fontFamily: FONT_FAMILY }}>
              <Input.Password
                placeholder="admin123"
                size="large"
                style={{
                  borderRadius: 12,
                  fontFamily: FONT_FAMILY,
                }}
              />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              style={{
                height: 48,
                borderRadius: 12,
                fontWeight: 600,
                fontSize: 15,
                fontFamily: FONT_FAMILY,
                background: ACCENT,
                border: 'none',
                boxShadow: `0 4px 14px ${ACCENT_SOFT}`,
              }}
            >
              进入控制台
            </Button>
          </Form>
        </Card>
        </ConfigProvider>
      </motion.div>
    </div>
  );
}
