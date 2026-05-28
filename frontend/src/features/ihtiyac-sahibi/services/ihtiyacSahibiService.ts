import api from '../../../services/api';

export type IhtiyacDurum = 'ACIL' | 'NORMAL' | 'DUSUK';
export type KayitTuru = 'BIREYSEL' | 'AILE';
export type MedeniDurum = 'EVLI' | 'BEKAR' | 'DUL' | 'BOSANMIS';
export type Cinsiyet = 'ERKEK' | 'KADIN';
export type CalismaDurumu = 'CALISMIYOR' | 'CALISIYOR' | 'EMEKLI' | 'OGRENCI';
export type KonutDurumu = 'KIRALIK' | 'EV_SAHIBI' | 'AKRABA_YANI' | 'DIGER';
export type Yakinlik = 'ES' | 'COCUK' | 'ANNE_BABA' | 'DIGER';
export type IhtiyacKayitDurum = 'BEKLEMEDE' | 'KARSILANDI' | 'KISMI';
export type YardimKategori = 'GIDA' | 'KIYAFET' | 'NAKIT' | 'BEYAZ_ESYA' | 'MOBILYA' | 'DIGER';
export type YardimBirim = 'ADET' | 'TL' | 'KG' | 'PAKET';

export interface IhtiyacSahibiListItem {
  id: string;
  kimlik_no: string;
  ad_soyad: string;
  telefon: string | null;
  kayit_turu: KayitTuru;
  oncelik: IhtiyacDurum;
  il: string;
  ilce: string | null;
  mahalle_koy: string | null;
  createdAt: string;
}

export interface HaneBireyi {
  id: string;
  ihtiyacSahibiId: string;
  ad_soyad: string | null;
  kimlik_no: string | null;
  dogum_tarihi: string | null;
  yakinlik: Yakinlik | null;
  engelli: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface YardimKalemRef {
  id: string;
  ad: string;
  kategori: YardimKategori;
  birim: YardimBirim;
}

export interface EkleyenUser {
  id: string;
  name: string | null;
  userCode: string;
}

export interface Ihtiyac {
  id: string;
  ihtiyacSahibiId: string;
  kalemId: string;
  kalem: YardimKalemRef;
  miktar: string;
  tarih: string;
  durum: IhtiyacKayitDurum;
  ekleyenUserId: string;
  ekleyenUser: EkleyenUser;
  createdAt: string;
}

export interface Yardim {
  id: string;
  ihtiyacSahibiId: string;
  kalemId: string;
  kalem: YardimKalemRef;
  miktar: string;
  tarih: string;
  ekleyenUserId: string;
  ekleyenUser: EkleyenUser;
  createdAt: string;
}

export interface IhtiyacNotu {
  id: string;
  ihtiyacSahibiId: string;
  userId: string;
  user: EkleyenUser;
  icerik: string;
  createdAt: string;
}

export interface IhtiyacSahibiCreatedBy {
  id: string;
  name: string | null;
  userCode: string;
}

export interface IhtiyacSahibiDetail {
  id: string;
  organizationId: string;
  kimlik_no: string;
  ad_soyad: string;
  telefon: string | null;
  kayit_turu: KayitTuru;
  medeni_durum: MedeniDurum;
  cinsiyet: Cinsiyet | null;
  dogum_tarihi: string | null;
  il: string;
  ilce: string | null;
  mahalle_koy: string | null;
  adres: string | null;
  oncelik: IhtiyacDurum;
  calisma_durumu: CalismaDurumu | null;
  konut_durumu: KonutDurumu | null;
  aylik_gelir: number | null;
  referans: string | null;
  createdByUserId: string | null;
  createdBy: IhtiyacSahibiCreatedBy | null;
  createdAt: string;
  updatedAt: string;
  haneBireyleri: HaneBireyi[];
  ihtiyaclar: Ihtiyac[];
  yardimlar: Yardim[];
  notlar: IhtiyacNotu[];
}

export interface ListResponse {
  items: IhtiyacSahibiListItem[];
  total: number;
  page: number;
  limit: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  oncelik?: IhtiyacDurum;
  kayit_turu?: KayitTuru;
  il?: string;
  ilce?: string;
  mahalle_koy?: string;
}

export interface CreatePayload {
  kimlik_no: string;
  ad_soyad: string;
  telefon?: string;
  kayit_turu: KayitTuru;
  medeni_durum: MedeniDurum;
  cinsiyet?: Cinsiyet;
  dogum_tarihi?: string;
  il: string;
  ilce?: string;
  mahalle_koy?: string;
  adres?: string;
  calisma_durumu?: CalismaDurumu;
  konut_durumu?: KonutDurumu;
  aylik_gelir?: number;
  referans?: string;
  oncelik?: IhtiyacDurum;
}

export interface HaneBireyiPayload {
  ad_soyad?: string;
  kimlik_no?: string;
  dogum_tarihi?: string;
  yakinlik?: Yakinlik;
  engelli?: boolean;
}

export interface IhtiyacPayload {
  kalemId: string;
  miktar: number;
  tarih: string;
}

export interface YardimPayload {
  kalemId: string;
  miktar: number;
  tarih: string;
}

export async function listIhtiyacSahipleri(params?: ListParams): Promise<ListResponse> {
  const { data } = await api.get('/ihtiyac-sahibi', { params });
  return data;
}

export async function createIhtiyacSahibi(payload: CreatePayload): Promise<IhtiyacSahibiDetail> {
  const { data } = await api.post('/ihtiyac-sahibi', payload);
  return data.ihtiyacSahibi;
}

export async function getIhtiyacSahibi(id: string): Promise<IhtiyacSahibiDetail> {
  const { data } = await api.get(`/ihtiyac-sahibi/${id}`);
  return data.ihtiyacSahibi;
}

export async function updateIhtiyacSahibi(id: string, payload: Partial<CreatePayload>): Promise<IhtiyacSahibiDetail> {
  const { data } = await api.patch(`/ihtiyac-sahibi/${id}`, payload);
  return data.ihtiyacSahibi;
}

export async function changeDurum(id: string, oncelik: IhtiyacDurum): Promise<IhtiyacSahibiDetail> {
  const { data } = await api.patch(`/ihtiyac-sahibi/${id}/durum`, { oncelik });
  return data.ihtiyacSahibi;
}

export async function addHaneBireyi(id: string, payload: HaneBireyiPayload): Promise<HaneBireyi> {
  const { data } = await api.post(`/ihtiyac-sahibi/${id}/hane`, payload);
  return data.haneBireyi;
}

export async function updateHaneBireyi(id: string, bid: string, payload: HaneBireyiPayload): Promise<HaneBireyi> {
  const { data } = await api.patch(`/ihtiyac-sahibi/${id}/hane/${bid}`, payload);
  return data.haneBireyi;
}

export async function deleteHaneBireyi(id: string, bid: string): Promise<void> {
  await api.delete(`/ihtiyac-sahibi/${id}/hane/${bid}`);
}

export async function addIhtiyac(id: string, payload: IhtiyacPayload): Promise<Ihtiyac> {
  const { data } = await api.post(`/ihtiyac-sahibi/${id}/ihtiyaclar`, payload);
  return data.ihtiyac;
}

export async function changeIhtiyacDurum(id: string, iid: string, durum: IhtiyacKayitDurum): Promise<Ihtiyac> {
  const { data } = await api.patch(`/ihtiyac-sahibi/${id}/ihtiyaclar/${iid}/durum`, { durum });
  return data.ihtiyac;
}

export async function deleteIhtiyac(id: string, iid: string): Promise<void> {
  await api.delete(`/ihtiyac-sahibi/${id}/ihtiyaclar/${iid}`);
}

export async function addYardim(id: string, payload: YardimPayload): Promise<Yardim> {
  const { data } = await api.post(`/ihtiyac-sahibi/${id}/yardimlar`, payload);
  return data.yardim;
}

export async function deleteYardim(id: string, yid: string): Promise<void> {
  await api.delete(`/ihtiyac-sahibi/${id}/yardimlar/${yid}`);
}

export async function addNot(id: string, icerik: string): Promise<IhtiyacNotu> {
  const { data } = await api.post(`/ihtiyac-sahibi/${id}/notlar`, { icerik });
  return data.not;
}

export async function deleteNot(id: string, nid: string): Promise<void> {
  await api.delete(`/ihtiyac-sahibi/${id}/notlar/${nid}`);
}
