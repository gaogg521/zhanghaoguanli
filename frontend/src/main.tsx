import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider, theme } from 'antd';
import App from './App.tsx';
import 'antd/dist/reset.css';

const purpleBlueTheme = {
  token: {
    colorPrimary: '#6D5EF3',
    colorInfo: '#6D5EF3',
    borderRadius: 10,
    fontFamily:
      "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, 'Apple Color Emoji', 'Segoe UI Emoji'",
  },
  algorithm: theme.defaultAlgorithm,
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider theme={purpleBlueTheme}>
      <App />
    </ConfigProvider>
  </React.StrictMode>
);
