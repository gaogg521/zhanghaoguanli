import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout, Menu } from 'antd';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Platforms from './pages/Platforms';
import Accounts from './pages/Accounts';
import Assets from './pages/Assets';
import Tasks from './pages/Tasks';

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
    { key: '/tasks', label: '任务' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220}>
        <div style={{ color: 'white', padding: 16, fontWeight: 700 }}>ContentHub</div>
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
        <Header style={{ background: '#fff', padding: '0 16px' }}>管理后台</Header>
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
