import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Users, ToggleLeft, ToggleRight, Trash2, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  listOrganizations,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  createOrgAdmin,
} from './services/organizationsService';
import type { Organization } from '../../types';
import Modal from '../../components/shared/Modal';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ö/g, 'o')
    .replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/ğ/g, 'g')
    .replace(/İ/g, 'i').replace(/Ş/g, 's').replace(/Ö/g, 'o')
    .replace(/Ü/g, 'u').replace(/Ç/g, 'c').replace(/Ğ/g, 'g')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default function OrganizationsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState<Organization | null>(null);
  const [orgName, setOrgName] = useState('');
  const [newAdmin, setNewAdmin] = useState({ name: '', password: '' });
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState('');

  const slug = toSlug(orgName);

  const { data, isLoading } = useQuery({
    queryKey: ['organizations', search],
    queryFn: () => listOrganizations({ search: search || undefined }),
  });

  const createOrgMut = useMutation({
    mutationFn: createOrganization,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['organizations'] });
      setShowCreateOrg(false);
      setOrgName('');
      setError('');
    },
    onError: (e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateOrganization(id, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizations'] }),
  });

  const deleteMut = useMutation({
    mutationFn: deleteOrganization,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['organizations'] }),
    onError: (e: { response?: { data?: { message?: string } } }) => alert(e.response?.data?.message ?? 'Silinemedi'),
  });

  const createAdminMut = useMutation({
    mutationFn: ({ orgId, payload }: { orgId: string; payload: { name: string; password: string } }) =>
      createOrgAdmin(orgId, payload),
    onSuccess: (user) => {
      setCreatedCode(user.userCode);
      setNewAdmin({ name: '', password: '' });
      setError('');
    },
    onError: (e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'Hata oluştu'),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2"><Building2 size={20} /> Kurumlar</h1>
        <button
          onClick={() => { setShowCreateOrg(true); setError(''); }}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus size={16} /> Yeni Kurum
        </button>
      </div>

      <input
        type="text"
        placeholder="Kurum adı veya slug ara…"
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
                <th className="px-4 py-3">Kurum Adı</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Kullanıcı</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {data?.organizations.map((org) => (
                <tr key={org.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{org.name}</td>
                  <td className="px-4 py-3 font-mono text-muted-foreground text-xs">{org.slug}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1"><Users size={14} /> {org._count?.users ?? 0}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${org.isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                      {org.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        title="Detay"
                        onClick={() => navigate(`/super-admin/organizations/${org.id}`)}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <ChevronRight size={15} />
                      </button>
                      <button
                        title="Yönetici Ekle"
                        onClick={() => { setShowCreateAdmin(org); setCreatedCode(''); setError(''); }}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <Plus size={15} />
                      </button>
                      <button
                        title={org.isActive ? 'Pasifleştir' : 'Aktifleştir'}
                        onClick={() => toggleMut.mutate({ id: org.id, isActive: !org.isActive })}
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        {org.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                      </button>
                      <button
                        title="Sil"
                        onClick={() => { if (confirm('Kurumu silmek istediğinize emin misiniz?')) deleteMut.mutate(org.id); }}
                        className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data?.organizations.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">Kurum bulunamadı.</p>
          )}
        </div>
      )}

      {/* Kurum Oluştur Modal */}
      <Modal open={showCreateOrg} onClose={() => { setShowCreateOrg(false); setOrgName(''); }} title="Yeni Kurum Oluştur">
        <div className="space-y-3">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-1">
            <label className="text-sm font-medium">Kurum Adı</label>
            <input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              placeholder="Örnek Yardımlaşma Derneği"
            />
          </div>
          {orgName && (
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Slug (otomatik)</label>
              <p className="rounded-md bg-muted px-3 py-2 text-sm font-mono text-muted-foreground">{slug}</p>
            </div>
          )}
          <button
            onClick={() => createOrgMut.mutate({ name: orgName, slug })}
            disabled={createOrgMut.isPending || !orgName || !slug}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {createOrgMut.isPending ? 'Oluşturuluyor…' : 'Oluştur'}
          </button>
        </div>
      </Modal>

      {/* Yönetici Oluştur Modal */}
      <Modal open={!!showCreateAdmin} onClose={() => { setShowCreateAdmin(null); setCreatedCode(''); }} title={`Yönetici Ekle — ${showCreateAdmin?.name}`}>
        {createdCode ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">Yönetici oluşturuldu. Kullanıcı kodunu not alın:</p>
            <p className="rounded-md bg-muted py-4 text-3xl font-mono font-bold tracking-widest">{createdCode}</p>
            <p className="text-xs text-destructive font-medium">Bu kod bir daha gösterilmeyecek!</p>
            <button onClick={() => { setShowCreateAdmin(null); setCreatedCode(''); }}
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Tamam
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="space-y-1">
              <label className="text-sm font-medium">İsim</label>
              <input value={newAdmin.name} onChange={(e) => setNewAdmin((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Ad Soyad" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Geçici Şifre</label>
              <input type="password" value={newAdmin.password} onChange={(e) => setNewAdmin((p) => ({ ...p, password: e.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="En az 8 karakter" />
            </div>
            <button
              onClick={() => showCreateAdmin && createAdminMut.mutate({ orgId: showCreateAdmin.id, payload: newAdmin })}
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
