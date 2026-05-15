import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ShieldCheck, ArchiveRestore } from 'lucide-react';
import { listOrgUsers, listArchivedOrgUsers, createOrgUser, updateOrgUser, deleteOrgUser, restoreOrgUser, getUserPermissions, updateUserPermissions } from './services/orgAdminService';
import { CITY_NAMES, getCounties } from '../../data/turkeyGeo';
import type { User, UserPermission, GeoScope } from '../../types';
import Modal from '../../components/shared/Modal';
import { cn } from '../../lib/utils';

const SCOPE_LABELS: Record<GeoScope, string> = {
  NATIONAL: 'Tüm Türkiye',
  CITY: 'Şehir',
  DISTRICT: 'İlçe',
};

const PAGES = [
  { key: 'basvurular', label: 'Başvurular' },
  { key: 'raporlar', label: 'Raporlar' },
];

type Tab = 'active' | 'deleted';

export default function OrgUsersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>('active');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [permUser, setPermUser] = useState<User | null>(null);
  const [perms, setPerms] = useState<UserPermission[]>([]);
  const [createdCode, setCreatedCode] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({ name: '', password: '', scope: 'NATIONAL' as GeoScope, il: '', ilce: '' });

  const { data: activeData, isLoading: activeLoading } = useQuery({
    queryKey: ['org-users', search],
    queryFn: () => listOrgUsers({ search: search || undefined }),
    enabled: tab === 'active',
  });

  const { data: deletedData, isLoading: deletedLoading } = useQuery({
    queryKey: ['org-users-archived', search],
    queryFn: () => listArchivedOrgUsers({ search: search || undefined }),
    enabled: tab === 'deleted',
  });

  const createMut = useMutation({
    mutationFn: createOrgUser,
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: ['org-users'] });
      setCreatedCode(user.userCode);
      setError('');
    },
    onError: (e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'Hata'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateOrgUser>[1] }) => updateOrgUser(id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-users'] }); setEditUser(null); },
    onError: (e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'Hata'),
  });

  const deleteMut = useMutation({
    mutationFn: deleteOrgUser,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['org-users'] }),
    onError: (e: { response?: { data?: { message?: string } } }) => alert(e.response?.data?.message ?? 'Silinemedi'),
  });

  const restoreMut = useMutation({
    mutationFn: restoreOrgUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org-users-archived'] });
      qc.invalidateQueries({ queryKey: ['org-users'] });
    },
    onError: (e: { response?: { data?: { message?: string } } }) => alert(e.response?.data?.message ?? 'Geri alınamadı'),
  });

  const permMut = useMutation({
    mutationFn: ({ id, permissions }: { id: string; permissions: UserPermission[] }) => updateUserPermissions(id, permissions),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-users'] }); setPermUser(null); },
  });

  async function openPerms(user: User) {
    const p = await getUserPermissions(user.id);
    const merged = PAGES.map((page) => {
      const existing = p.find((x) => x.page === page.key);
      return existing ?? { page: page.key, canView: false, canCreate: false, canEdit: false, canDelete: false };
    });
    setPerms(merged);
    setPermUser(user);
  }

  function togglePerm(page: string, action: keyof Omit<UserPermission, 'page'>) {
    setPerms((prev) => prev.map((p) => p.page === page ? { ...p, [action]: !p[action] } : p));
  }

  function switchTab(newTab: Tab) {
    setTab(newTab);
    setSearch('');
  }

  const counties = getCounties(form.il);
  const isLoading = tab === 'active' ? activeLoading : deletedLoading;
  const users = tab === 'active' ? (activeData?.users ?? []) : (deletedData?.users ?? []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Kullanıcılar</h1>
        {tab === 'active' && (
          <button
            onClick={() => { setShowCreate(true); setCreatedCode(''); setError(''); setForm({ name: '', password: '', scope: 'NATIONAL', il: '', ilce: '' }); }}
            className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus size={16} /> Yeni Kullanıcı
          </button>
        )}
      </div>

      {/* Sekmeler */}
      <div className="flex border-b border-border">
        <button
          onClick={() => switchTab('active')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            tab === 'active'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          Aktif
        </button>
        <button
          onClick={() => switchTab('deleted')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            tab === 'deleted'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          Silinenler
        </button>
      </div>

      <input
        type="text"
        placeholder="Ad veya kod ara…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Yükleniyor…</p>
      ) : (
        <div className="rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase text-muted-foreground">
                <th className="px-4 py-3">İsim</th>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Kapsam</th>
                {tab === 'active' && <th className="px-4 py-3">Durum</th>}
                <th className="px-4 py-3">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className={cn('px-4 py-3 font-medium', tab === 'deleted' && 'text-muted-foreground')}>{u.name ?? '-'}</td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">{u.userCode}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {SCOPE_LABELS[u.scope ?? 'NATIONAL']}
                    {u.il && ` / ${u.il}`}
                    {u.ilce && ` / ${u.ilce}`}
                  </td>
                  {tab === 'active' && (
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.isActive ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                  )}
                  <td className="px-4 py-3">
                    {tab === 'active' ? (
                      <div className="flex items-center gap-2">
                        <button title="Yetkileri Düzenle" onClick={() => openPerms(u)} className="rounded p-1 text-muted-foreground hover:bg-accent"><ShieldCheck size={15} /></button>
                        <button title="Düzenle" onClick={() => { setEditUser(u); setError(''); }} className="rounded p-1 text-muted-foreground hover:bg-accent"><Pencil size={15} /></button>
                        <button
                          title="Sil"
                          onClick={() => { if (confirm('Kullanıcı silinecek. Silinenler sekmesinden geri alabilirsiniz. Devam edilsin mi?')) deleteMut.mutate(u.id); }}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ) : (
                      <button
                        title="Geri Al"
                        onClick={() => { if (confirm(`"${u.name ?? u.userCode}" geri alınacak. Devam edilsin mi?`)) restoreMut.mutate(u.id); }}
                        disabled={restoreMut.isPending}
                        className="flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 disabled:opacity-50"
                      >
                        <ArchiveRestore size={14} />
                        Geri Al
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {tab === 'active' ? 'Kullanıcı bulunamadı.' : 'Silinmiş kullanıcı yok.'}
            </p>
          )}
        </div>
      )}

      {/* Kullanıcı Oluştur Modal */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setCreatedCode(''); }} title="Yeni Kullanıcı Oluştur">
        {createdCode ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">Kullanıcı oluşturuldu. Kodu not alın:</p>
            <p className="rounded-md bg-muted py-4 text-3xl font-mono font-bold tracking-widest">{createdCode}</p>
            <p className="text-xs text-destructive font-medium">Bu kod bir daha gösterilmeyecek!</p>
            <button onClick={() => { setShowCreate(false); setCreatedCode(''); }}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Tamam
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-1">
              <label className="text-sm font-medium">İsim</label>
              <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="Ad Soyad" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Geçici Şifre</label>
              <input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" placeholder="En az 8 karakter" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Coğrafi Kapsam</label>
              <select value={form.scope} onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value as GeoScope, il: '', ilce: '' }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring">
                <option value="NATIONAL">Tüm Türkiye</option>
                <option value="CITY">Şehir</option>
                <option value="DISTRICT">İlçe</option>
              </select>
            </div>
            {(form.scope === 'CITY' || form.scope === 'DISTRICT') && (
              <div className="space-y-1">
                <label className="text-sm font-medium">İl</label>
                <select value={form.il} onChange={(e) => setForm((p) => ({ ...p, il: e.target.value, ilce: '' }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring">
                  <option value="">İl seçin</option>
                  {CITY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
            {form.scope === 'DISTRICT' && form.il && (
              <div className="space-y-1">
                <label className="text-sm font-medium">İlçe</label>
                <select value={form.ilce} onChange={(e) => setForm((p) => ({ ...p, ilce: e.target.value }))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring">
                  <option value="">İlçe seçin</option>
                  {counties.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
            <button
              onClick={() => createMut.mutate({ name: form.name, password: form.password, scope: form.scope, il: form.il || undefined, ilce: form.ilce || undefined })}
              disabled={createMut.isPending || !form.name || form.password.length < 8}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {createMut.isPending ? 'Oluşturuluyor…' : 'Kullanıcı Oluştur'}
            </button>
          </div>
        )}
      </Modal>

      {/* Düzenle Modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Kullanıcı Düzenle">
        {editUser && (
          <div className="space-y-3">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-1">
              <label className="text-sm font-medium">İsim</label>
              <input defaultValue={editUser.name ?? ''} id="edit-name"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium">Durum</label>
              <button
                onClick={() => updateMut.mutate({ id: editUser.id, payload: { isActive: !editUser.isActive } })}
                className={`rounded-full px-3 py-1 text-xs font-medium ${editUser.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
              >
                {editUser.isActive ? 'Aktif → Pasif yap' : 'Pasif → Aktif yap'}
              </button>
            </div>
            <button
              onClick={() => {
                const name = (document.getElementById('edit-name') as HTMLInputElement)?.value;
                updateMut.mutate({ id: editUser.id, payload: { name: name || undefined } });
              }}
              disabled={updateMut.isPending}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {updateMut.isPending ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
          </div>
        )}
      </Modal>

      {/* Yetki Modal */}
      <Modal open={!!permUser} onClose={() => setPermUser(null)} title={`Yetkiler — ${permUser?.name ?? permUser?.userCode}`}>
        {permUser && (
          <div className="space-y-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase text-muted-foreground">
                  <th className="pb-2">Sayfa</th>
                  <th className="pb-2 text-center">Görüntüle</th>
                  <th className="pb-2 text-center">Ekle</th>
                  <th className="pb-2 text-center">Düzenle</th>
                  <th className="pb-2 text-center">Sil</th>
                </tr>
              </thead>
              <tbody>
                {perms.map((p) => {
                  const label = PAGES.find((x) => x.key === p.page)?.label ?? p.page;
                  return (
                    <tr key={p.page} className="border-t">
                      <td className="py-2 font-medium">{label}</td>
                      {(['canView', 'canCreate', 'canEdit', 'canDelete'] as const).map((action) => (
                        <td key={action} className="py-2 text-center">
                          <input type="checkbox" checked={p[action]} onChange={() => togglePerm(p.page, action)} className="h-4 w-4 cursor-pointer" />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button
              onClick={() => permMut.mutate({ id: permUser.id, permissions: perms })}
              disabled={permMut.isPending}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {permMut.isPending ? 'Kaydediliyor…' : 'Yetkileri Kaydet'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
