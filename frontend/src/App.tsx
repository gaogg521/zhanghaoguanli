import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Button, Layout, Menu } from 'antd';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Platforms from './pages/Platforms';
import Accounts from './pages/Accounts';
import AccountDetail from './pages/AccountDetail';
import KolList from './pages/KolList';
import KolDetail from './pages/KolDetail';
import SocialHotspots from './pages/SocialHotspots';
import SocialViral from './pages/SocialViral';
import Assets from './pages/Assets';
import Tasks from './pages/Tasks';
import Drafts from './pages/Drafts';
import DistributionTasks from './pages/DistributionTasks';
import Metrics from './pages/Metrics';
import Leads from './pages/Leads';
import Kpi from './pages/Kpi';
import Roles from './pages/Roles';
import Brands from './pages/Brands';
const { Header, Content, Sider } = Layout;

function requireAuth(element: React.ReactElement) {
  const token = localStorage.getItem('access_token');
  return token ? element : <Navigate to="/login" replace />;
}

function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAccounts = location.pathname === '/accounts' || location.pathname.startsWith('/accounts/');
  const isKol = location.pathname === '/kol' || location.pathname.startsWith('/kol/');
  const isSocial = location.pathname.startsWith('/social/');
  const items = [
    { key: '/', label: '数据大盘' },
    { key: '/platforms', label: '平台' },
    { key: '/accounts', label: '账号矩阵' },
    { key: '/kol', label: 'KOL~KOC管理' },
    {
      key: 'social',
      label: '社媒分析',
      children: [
        { key: '/social/hotspots', label: '社媒热点分析' },
        { key: '/social/viral', label: '爆款作品分析' },
      ],
    },
    { key: '/metrics', label: '数据监测' },
    { key: '/assets', label: '素材库' },
    { key: '/drafts', label: '稿件' },
    { key: '/distribution_tasks', label: '分发任务' },
    { key: '/leads', label: '线索' },
    { key: '/kpi', label: '绩效考核' },
    { key: '/roles', label: '角色权限' },
    { key: '/brands', label: '品牌竞品' },
    { key: '/tasks', label: '任务(旧)' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        width={220}
        style={{
          background:
            'radial-gradient(900px 500px at 20% 10%, rgba(109,94,243,0.45), transparent 60%), linear-gradient(180deg, #0B1026 0%, #090B18 100%)',
        }}
      >
        <div style={{ color: 'white', padding: 16 }}>
          <div style={{ fontWeight: 800, letterSpacing: 0.3, fontSize: 14, lineHeight: 1.35 }}>多平台的账户和内容管理系统</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 6 }}>账号矩阵 · 内容运营</div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[isAccounts ? '/accounts' : isKol ? '/kol' : isSocial ? location.pathname : location.pathname]}
          defaultOpenKeys={['social']}
          items={items}
          onClick={(e) => {
            window.location.href = e.key;
          }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: 'transparent', padding: '12px 16px' }}>
          <div
            style={{
              height: 48,
              borderRadius: 14,
              background: '#f5f6f8',
              border: '1px solid rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 14px 0 18px',
              fontWeight: 700,
            }}
          >
            <span>管理后台</span>
            <Button
              type="text"
              onClick={() => {
                localStorage.removeItem('access_token');
                localStorage.removeItem('user_permissions');
                localStorage.removeItem('user_role');
                window.location.href = '/login';
              }}
              style={{ fontWeight: 500 }}
            >
              退出
            </Button>
          </div>
        </Header>
        <Content
          style={{
            margin: 16,
            background: isAccounts || isKol || isSocial ? '#fff' : '#f0f2f5',
            minHeight: 'calc(100vh - 88px)',
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={requireAuth(
            <Shell>
              <Dashboard />
            </Shell>
          )}
        />
        <Route
          path="/platforms"
          element={requireAuth(
            <Shell>
              <Platforms />
            </Shell>
          )}
        />
        <Route
          path="/accounts"
          element={requireAuth(
            <Shell>
              <Accounts />
            </Shell>
          )}
        />
        <Route
          path="/accounts/:id"
          element={requireAuth(
            <Shell>
              <AccountDetail />
            </Shell>
          )}
        />
        <Route
          path="/kol"
          element={requireAuth(
            <Shell>
              <KolList />
            </Shell>
          )}
        />
        <Route
          path="/kol/:id"
          element={requireAuth(
            <Shell>
              <KolDetail />
            </Shell>
          )}
        />
        <Route
          path="/assets"
          element={requireAuth(
            <Shell>
              <Assets />
            </Shell>
          )}
        />
        <Route
          path="/drafts"
          element={requireAuth(
            <Shell>
              <Drafts />
            </Shell>
          )}
        />
        <Route
          path="/distribution_tasks"
          element={requireAuth(
            <Shell>
              <DistributionTasks />
            </Shell>
          )}
        />
        <Route
          path="/social/hotspots"
          element={requireAuth(
            <Shell>
              <SocialHotspots />
            </Shell>
          )}
        />
        <Route
          path="/social/viral"
          element={requireAuth(
            <Shell>
              <SocialViral />
            </Shell>
          )}
        />
        <Route
          path="/metrics"
          element={requireAuth(
            <Shell>
              <Metrics />
            </Shell>
          )}
        />
        <Route
          path="/leads"
          element={requireAuth(
            <Shell>
              <Leads />
            </Shell>
          )}
        />
        <Route
          path="/kpi"
          element={requireAuth(
            <Shell>
              <Kpi />
            </Shell>
          )}
        />
        <Route
          path="/roles"
          element={requireAuth(
            <Shell>
              <Roles />
            </Shell>
          )}
        />
        <Route
          path="/brands"
          element={requireAuth(
            <Shell>
              <Brands />
            </Shell>
          )}
        />
        <Route
          path="/tasks"
          element={requireAuth(
            <Shell>
              <Tasks />
            </Shell>
          )}
        />
      </Routes>
    </BrowserRouter>
  );
}
