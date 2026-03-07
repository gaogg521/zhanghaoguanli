import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout, Menu } from 'antd';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

const { Header, Content, Sider } = Layout;

function requireAuth(element: React.ReactElement) {
  const token = localStorage.getItem('access_token');
  return token ? element : <Navigate to="/login" replace />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220}>
        <div style={{ color: 'white', padding: 16, fontWeight: 700 }}>ContentHub</div>
        <Menu
          theme="dark"
          mode="inline"
          items={[
            { key: 'dashboard', label: 'Dashboard' },
          ]}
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
      </Routes>
    </BrowserRouter>
  );
}
