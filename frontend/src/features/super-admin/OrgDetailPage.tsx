import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, Plus, ShieldCheck, User, ToggleLeft, ToggleRight } from 'lucide-react';
import { getOrganization, createOrgAdmin, updateOrganization } from './services/organizationsService';
import Modal from '../../components/shared/Modal';
import type { User as UserType } from '../../types';

const SCOPE_LABELS = { NATIONAL: 'Tüm Türkiye', CITY: 'Şehir', DISTRICT: 'İlçe' } as const;

export default function OrgDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', password: '' });
  const [createdCode, setCreatedCode] = useState('');
  const [error, setError] = useState('');

  const { data: org, isLoading } = useQuery({
    queryKey: ['org-detail', id],
    queryFn: () => getOrganization(id!),
    enabled: !!id,
  });

  const toggleMut = useMutation({
    mutationFn: (isActive: boolean) => updateOrganization(id!, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['org-detail', id] }),
  });

  const createAdminMut = useMutation({
    mutationFn: (payload: { name: string; password: string }) => createOrgAdmin(id!, payload),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: ['org-detail', id] });
      setCreatedCode(user.userCode);
      setNewAdmin({ name: '', password: '' });
      setError('');
    },
    onError: (e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="text-sm text-muted-foreground">Yükleniyor…</p>
      </div>
    );
  }

  if (!org) {
    return (
      <div className="p-6">
        <p className="text-sm text-destructive">Kurum bulunamadı.</p>
      </div>
    );
  }

  const admins = org.users.filter((u) => u.role === 'ORG_ADMIN');
  const users = org.users.filter((u) => u.role === 'ORG_USER');

  return (
    <div className="p-6 space-y-6">
      {/* Üst bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/super-admin/organizations')}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Building2 size={20} />
          {org.name}
        </h1>
      </div>

      {/* Kurum Bilgi Kartı */}
      <div className="rounded-lg border bg-card p-5 shadow-sm space-y-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Slug</p>
            <p className="font-mono text-sm">{org.slug}</p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Oluşturulma</p>
            <p className="text-sm">{new Date(org.createdAt).toLocaleDateString('tr-TR')}</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${org.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
            {org.isActive ? 'Aktif' : 'Pasif'}
          </span>
          <button
            onClick={() => toggleMut.mutate(!org.isActive)}
            disabled={toggleMut.isPending}
            className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50"
          >
            {org.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
            {org.isActive ? 'Pasifleştir' : 'Aktifleştir'}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-2 border-t">
          <div className="text-center">
            <p className="text-2xl font-bold">{org._count.users}</p>
            <p className="text-xs text-muted-foreground">Toplam Kullanıcı</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{admins.length}</p>
            <p className="text-xs text-muted-foreground">Yönetici</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{users.length}</p>
            <p className="text-xs text-muted-foreground">Kullanıcı</p>
          </div>
        </div>
      </div>

      {/* Yöneticiler */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2"><ShieldCheck size={16} /> Yöneticiler</h2>
          <button
            onClick={() => { setShowAddAdmin(true); setCreatedCode(''); setError(''); }}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus size={14} /> Yönetici Ekle
          </button>
        </div>
        <UserTable users={admins} emptyText="Henüz yönetici yok." />
      </section>

      {/* Kullanıcılar */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2"><User size={16} /> Kullanıcılar</h2>
        <UserTable users={users} emptyText="Henüz kullanıcı yok." showScope />
      </section>

      {/* Yönetici Ekle Modal */}
      <Modal open={showAddAdmin} onClose={() => { setShowAddAdmin(false); setCreatedCode(''); }} title="Yönetici Ekle">
        {createdCode ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">Yönetici oluşturuldu. Kullanıcı kodunu not alın:</p>
            <p className="rounded-md bg-muted py-4 text-3xl font-mono font-bold tracking-widest">{createdCode}</p>
            <p className="text-xs text-destructive font-medium">Bu kod bir daha gösterilmeyecek!</p>
            <button
              onClick={() => { setShowAddAdmin(false); setCreatedCode(''); }}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Tamam
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-1">
              <label className="text-sm font-medium">İsim</label>
              <input
                value={newAdmin.name}
                onChange={(e) => setNewAdmin((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Ad Soyad"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Geçici Şifre</label>
              <input
                type="password"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin((p) => ({ ...p, password: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="En az 8 karakter"
              />
            </div>
            <button
              onClick={() => createAdminMut.mutate(newAdmin)}
              disabled={createAdminMut.isPending || !newAdmin.name || newAdmin.password.length < 8}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {createAdminMut.isPending ? 'Oluşturuluyor…' : 'Yönetici Oluştur'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function UserTable({ users, emptyText, showScope }: { users: UserType[]; emptyText: string; showScope?: boolean }) {
  if (users.length === 0) {
    return <p className="text-sm text-muted-foreground py-4 text-center border rounded-md">{emptyText}</p>;
  }

  return (
    <div className="rounded-md border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase text-muted-foreground">
            <th className="px-4 py-3">İsim</th>
            <th className="px-4 py-3">Kod</th>
            {showScope && <th className="px-4 py-3">Kapsam</th>}
            <th className="px-4 py-3">Durum</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
              <td className="px-4 py-3 font-medium">{u.name ?? '—'}</td>
              <td className="px-4 py-3 font-mono text-muted-foreground">{u.userCode}</td>
              {showScope && (
                <td className="px-4 py-3 text-muted-foreground text-xs">
                  {SCOPE_LABELS[u.scope ?? 'NATIONAL']}
                  {u.il && ` / ${u.il}`}
                  {u.ilce && ` / ${u.ilce}`}
                </td>
              )}
              <td className="px-4 py-3">
                <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${u.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                  {u.isActive ? 'Aktif' : 'Pasif'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
