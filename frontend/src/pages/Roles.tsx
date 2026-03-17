import { Button, Card, Form, Input, Modal, Select, Table, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Page } from '../lib/motion';

type Role = { id: number; name: string; display_name: string; data_scope: string; permissions: string };

const DATA_SCOPE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'team', label: '团队' },
  { value: 'self', label: '本人' },
];

const PERMISSION_OPTIONS = [
  { value: 'dashboard', label: 'dashboard' },
  { value: 'accounts', label: 'accounts' },
  { value: 'export', label: 'export' },
  { value: 'drafts', label: 'drafts' },
  { value: 'drafts_submit', label: 'drafts_submit（提审）' },
  { value: 'drafts_approve', label: 'drafts_approve（通过/驳回）' },
  { value: 'publish', label: 'publish' },
  { value: 'leads', label: 'leads' },
  { value: 'kpi', label: 'kpi' },
  { value: 'roles', label: 'roles（角色管理）' },
  { value: 'metrics', label: 'metrics' },
];

function getPermissions(): string[] {
  try {
    const raw = localStorage.getItem('user_permissions');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function parsePermissions(permissions: string): string[] {
  if (!permissions || !permissions.trim()) return [];
  try {
    const arr = JSON.parse(permissions);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function Roles() {
  const [rows, setRows] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [userPerms, setUserPerms] = useState<string[]>(() => getPermissions());
  const [editOpen, setEditOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const load = () => {
    setLoading(true);
    api
      .get('/roles')
      .then((r) => setRows(r.data))
      .catch((e: unknown) => {
        const msg = (e as { apiMessage?: string })?.apiMessage;
        message.error(msg ? `加载失败: ${msg}` : '加载失败');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (localStorage.getItem('access_token') && userPerms.length === 0) {
      api.get('/auth/me').then((r) => {
        const perms = r.data?.permissions ?? [];
        if (Array.isArray(perms) && perms.length) {
          localStorage.setItem('user_permissions', JSON.stringify(perms));
          setUserPerms(perms);
        }
      }).catch(() => {});
    }
  }, [userPerms.length]);

  const canEdit = userPerms.includes('roles');

  const openEdit = (role: Role) => {
    setEditingRole(role);
    form.setFieldsValue({
      display_name: role.display_name,
      data_scope: role.data_scope,
      permissions: parsePermissions(role.permissions),
    });
    setEditOpen(true);
  };

  const closeEdit = () => {
    setEditOpen(false);
    setEditingRole(null);
    form.resetFields();
  };

  const onEditSubmit = async () => {
    const values = await form.validateFields();
    if (!editingRole) return;
    setSaving(true);
    try {
      await api.patch(`/roles/${editingRole.id}`, {
        display_name: values.display_name,
        data_scope: values.data_scope,
        permissions: JSON.stringify(values.permissions || []),
      });
      message.success('已保存');
      closeEdit();
      load();
    } catch (e: unknown) {
      const msg = (e as { apiMessage?: string })?.apiMessage;
      message.error(msg || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <Card>
        <Typography.Title level={4}>角色与权限</Typography.Title>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 16 }}>
          预设：超级管理员/团队管理员拥有「提审」+「通过/驳回」；运营专员仅「提审」。用户表 role 与角色名一致时生效（如 super_admin、team_admin、ops）；role=admin 视为全部权限。拥有「角色管理」权限（如超级管理员）可编辑下方角色。
        </Typography.Paragraph>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          columns={[
            { title: 'ID', dataIndex: 'id', width: 64 },
            { title: '角色名', dataIndex: 'name', width: 120 },
            { title: '显示名', dataIndex: 'display_name', width: 120 },
            { title: '数据权限', dataIndex: 'data_scope', width: 100 },
            { title: '功能权限', dataIndex: 'permissions', ellipsis: true },
            ...(canEdit
              ? [{
                  title: '操作',
                  key: 'action',
                  width: 100,
                  render: (_: unknown, r: Role) => (
                    <Button type="link" size="small" onClick={() => openEdit(r)}>
                      编辑
                    </Button>
                  ),
                }]
              : []),
          ]}
        />
        <Modal
          title="编辑角色"
          open={editOpen}
          onCancel={closeEdit}
          onOk={onEditSubmit}
          confirmLoading={saving}
          okText="保存"
          cancelText="取消"
          destroyOnClose
        >
          {editingRole && (
            <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
              <Form.Item label="角色名">
                <Input value={editingRole.name} disabled />
              </Form.Item>
              <Form.Item name="display_name" label="显示名" rules={[{ required: true, message: '请填写显示名' }]}>
                <Input placeholder="如：超级管理员" />
              </Form.Item>
              <Form.Item name="data_scope" label="数据权限" rules={[{ required: true }]}>
                <Select options={DATA_SCOPE_OPTIONS} placeholder="选择数据权限" />
              </Form.Item>
              <Form.Item name="permissions" label="功能权限">
                <Select
                  mode="multiple"
                  allowClear
                  placeholder="选择功能权限"
                  options={PERMISSION_OPTIONS}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Form>
          )}
        </Modal>
      </Card>
    </Page>
  );
}
