import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Building2, Clock, Users, UserCheck, FileText,
  AlertCircle, ChevronRight, Calendar, TrendingUp,
} from 'lucide-react';
import { useAuthContext } from '../auth/AuthContext';
import { getDashboardStats } from './dashboardService';
import { usePermission } from '../../hooks/usePermission';

const SCOPE_LABELS = {
  NATIONAL: 'Tüm Türkiye',
  CITY: 'Şehir',
  DISTRICT: 'İlçe',
} as const;

const SCOPE_COLOR = {
  NATIONAL: 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  CITY: 'bg-violet-50 dark:bg-violet-950 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  DISTRICT: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
} as const;

const IHTIYAC_DURUM_COLORS: Record<string, string> = {
  AKTIF: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  PASIF: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  BEKLEMEDE: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
};

const IHTIYAC_DURUM_LABELS: Record<string, string> = {
  AKTIF: 'Aktif',
  PASIF: 'Pasif',
  BEKLEMEDE: 'Beklemede',
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Az önce';
  if (mins < 60) return `${mins}dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}sa önce`;
  const days = Math.floor(hours / 24);
  return `${days}g önce`;
}

interface StatCardProps {
  label: string;
  value: number | string;
  sub?: string;
  Icon: React.ElementType;
  color: string;
  urgent?: boolean;
  onClick?: () => void;
}

function StatCard({ label, value, sub, Icon, color, urgent, onClick }: StatCardProps) {
  return (
    <div
      onClick={onClick}
      className={`relative rounded-xl border bg-card p-5 shadow-sm transition-shadow ${onClick ? 'cursor-pointer hover:shadow-md' : ''} ${urgent && Number(value) > 0 ? 'border-orange-300 dark:border-orange-700' : ''}`}
    >
      {urgent && Number(value) > 0 && (
        <span className="absolute right-3 top-3 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
        </span>
      )}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={`mt-1.5 text-3xl font-bold ${urgent && Number(value) > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-foreground'}`}>
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={`rounded-lg p-2.5 ${color}`}>
          <Icon size={18} className="text-white" />
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return <div className="h-28 animate-pulse rounded-xl border bg-muted" />;
}

export default function DashboardPage() {
  const { user } = useAuthContext();
  const navigate = useNavigate();

  const onBasvuruPerm = usePermission('on-basvuru');
  const ihtiyacSahibiPerm = usePermission('ihtiyac-sahibi');
  const canViewOnBasvuru = onBasvuruPerm.canView;
  const canViewIhtiyacSahibi = ihtiyacSahibiPerm.canView;

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: getDashboardStats,
    refetchInterval: 60_000,
  });

  const scope = user?.scope ?? 'NATIONAL';
  const scopeLabel =
    scope === 'CITY' && user?.il
      ? user.il
      : scope === 'DISTRICT' && user?.il && user?.ilce
      ? `${user.il} / ${user.ilce}`
      : SCOPE_LABELS[scope];

  return (
    <div className="min-h-full p-6 md:p-8 space-y-6">

      {/* Başlık */}
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold">
              Hoş geldiniz{user?.name ? `, ${user.name}` : ''}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Kod: <span className="font-mono font-semibold text-foreground">{user?.userCode}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.organization && (
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-sm font-medium">
                <Building2 size={13} className="text-muted-foreground" />
                {user.organization.name}
              </span>
            )}
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${SCOPE_COLOR[scope]}`}>
              <MapPin size={13} />
              {scopeLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Ön Başvuru Metrikleri */}
      {canViewOnBasvuru && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            <FileText size={14} />
            Ön Başvurular
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {isLoading ? (
              <>
                <SkeletonCard /><SkeletonCard /><SkeletonCard />
              </>
            ) : (
              <>
                <StatCard
                  label="Beklemede"
                  value={data?.onBasvuru.beklemede ?? 0}
                  sub="İşlem bekliyor"
                  Icon={AlertCircle}
                  color="bg-orange-500"
                  urgent
                  onClick={() => navigate('/on-basvuru')}
                />
                <StatCard
                  label="Bugün Eklenen"
                  value={data?.onBasvuru.bugun ?? 0}
                  sub={new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                  Icon={Calendar}
                  color="bg-blue-500"
                  onClick={() => navigate('/on-basvuru')}
                />
                <StatCard
                  label="Bu Hafta"
                  value={data?.onBasvuru.buHafta ?? 0}
                  sub="Son 7 gün"
                  Icon={TrendingUp}
                  color="bg-violet-500"
                  onClick={() => navigate('/on-basvuru')}
                />
              </>
            )}
          </div>
        </section>
      )}

      {/* İhtiyaç Sahibi Metrikleri */}
      {canViewIhtiyacSahibi && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            <Users size={14} />
            İhtiyaç Sahipleri
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading ? (
              <>
                <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
              </>
            ) : (
              <>
                <StatCard
                  label="Toplam Kayıt"
                  value={data?.ihtiyacSahibi.toplam ?? 0}
                  Icon={Users}
                  color="bg-slate-600"
                  onClick={() => navigate('/ihtiyac-sahibi')}
                />
                <StatCard
                  label="Aktif"
                  value={data?.ihtiyacSahibi.aktif ?? 0}
                  Icon={UserCheck}
                  color="bg-emerald-600"
                  onClick={() => navigate('/ihtiyac-sahibi')}
                />
                <StatCard
                  label="Değerlendiriliyor"
                  value={data?.ihtiyacSahibi.beklemede ?? 0}
                  Icon={Clock}
                  color="bg-amber-500"
                  onClick={() => navigate('/ihtiyac-sahibi')}
                />
                <StatCard
                  label="Bugün Eklenen"
                  value={data?.ihtiyacSahibi.bugun ?? 0}
                  sub={new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                  Icon={Calendar}
                  color="bg-blue-500"
                  onClick={() => navigate('/ihtiyac-sahibi')}
                />
              </>
            )}
          </div>
        </section>
      )}

      {/* Alt satır: Bekleyen başvurular + Son kayıtlar */}
      {(canViewOnBasvuru || canViewIhtiyacSahibi) && !isLoading && (
        <div className="grid gap-6 lg:grid-cols-2">

          {/* Bekleyen Ön Başvurular */}
          {canViewOnBasvuru && (
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b px-5 py-4">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <AlertCircle size={15} className="text-orange-500" />
                  Bekleyen Ön Başvurular
                </span>
                <button
                  onClick={() => navigate('/on-basvuru')}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Tümünü gör →
                </button>
              </div>
              {data?.sonEklenenBasvurular.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                  <FileText size={28} className="mb-2 opacity-30" />
                  <p className="text-sm">Bekleyen başvuru yok</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {data?.sonEklenenBasvurular.map((b) => (
                    <li
                      key={b.id}
                      onClick={() => navigate(`/on-basvuru/${b.id}`)}
                      className="flex items-center justify-between px-5 py-3 hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium">{b.ad_soyad}</p>
                        <p className="text-xs text-muted-foreground">{b.il}{b.ilce ? ` / ${b.ilce}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">{timeAgo(b.createdAt)}</span>
                        <ChevronRight size={14} className="text-muted-foreground" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Son Eklenen Kayıtlar */}
          {canViewIhtiyacSahibi && (
            <div className="rounded-xl border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b px-5 py-4">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Users size={15} className="text-primary" />
                  Son Eklenen Kayıtlar
                </span>
                <button
                  onClick={() => navigate('/ihtiyac-sahibi')}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Tümünü gör →
                </button>
              </div>
              {data?.sonEklenenKayitlar.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                  <Users size={28} className="mb-2 opacity-30" />
                  <p className="text-sm">Henüz kayıt yok</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {data?.sonEklenenKayitlar.map((k) => (
                    <li
                      key={k.id}
                      onClick={() => navigate(`/ihtiyac-sahibi/${k.id}`)}
                      className="flex items-center justify-between px-5 py-3 hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium">{k.ad_soyad}</p>
                        <p className="text-xs text-muted-foreground">{k.il}{k.ilce ? ` / ${k.ilce}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${IHTIYAC_DURUM_COLORS[k.durum] ?? ''}`}>
                          {IHTIYAC_DURUM_LABELS[k.durum] ?? k.durum}
                        </span>
                        <span className="text-xs text-muted-foreground">{timeAgo(k.createdAt)}</span>
                        <ChevronRight size={14} className="text-muted-foreground" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Hiç yetki yoksa */}
      {!canViewOnBasvuru && !canViewIhtiyacSahibi && (
        <div className="rounded-xl border border-dashed bg-card p-10 text-center">
          <AlertCircle size={32} className="mx-auto mb-3 text-muted-foreground" />
          <h3 className="font-semibold">Henüz yetki atanmadı</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Kurum yöneticinizle iletişime geçin.
          </p>
        </div>
      )}
    </div>
  );
}
