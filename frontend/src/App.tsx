import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout, Menu } from 'antd';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Platforms from './pages/Platforms';
import Accounts from './pages/Accounts';
import Assets from './pages/Assets';
import Tasks from './pages/Tasks';
import Drafts from './pages/Drafts';
import DistributionTasks from './pages/DistributionTasks';

const { Header, Content, Sider } = Layout;

function requireAuth(element: React.ReactElement) {
  const token = localStorage.getItem('access_token');
  return token ? element : <Navigate to="/login" replace />;
}

function Shell({ children }: { children: React.ReactNode }) {
  const items = [
    { key: '/', label: 'Dashboard' },
    { key: '/platforms', label: '平台' },
    { key: '/accounts', label: '账号' },
    { key: '/assets', label: '素材' },
    { key: '/drafts', label: '稿件' },
    { key: '/distribution_tasks', label: '分发任务' },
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
          <div style={{ fontWeight: 800, letterSpacing: 0.3 }}>ContentHub</div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 4 }}>V1.1 Console</div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[window.location.pathname]}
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
              background: 'rgba(255,255,255,0.85)',
              border: '1px solid rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 14px',
              fontWeight: 700,
            }}
          >
            管理后台
          </div>
        </Header>
        <Content style={{ margin: 16 }}>{children}</Content>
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
