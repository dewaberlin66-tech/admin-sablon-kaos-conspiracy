import React, { useMemo, useState } from 'react';
import { Edit3, MessageCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { CustomerProfile } from '../types';

interface CustomersViewProps {
  customers: CustomerProfile[];
  onSaveCustomer: (payload: Partial<CustomerProfile>, existingId?: string) => Promise<void>;
  onDeleteCustomer: (customerId: string) => Promise<void>;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  onSaveCustomer,
  onDeleteCustomer,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Wonosari');
  const [village, setVillage] = useState('Tri Rukun');
  const [regency, setRegency] = useState('Kabupaten Boalemo');
  const [province, setProvince] = useState('Gorontalo');
  const [postalCode, setPostalCode] = useState('96262');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.village.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const openAdd = () => {
    setEditingId(undefined);
    setFullName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setDistrict('Wonosari');
    setVillage('Tri Rukun');
    setRegency('Kabupaten Boalemo');
    setProvince('Gorontalo');
    setPostalCode('96262');
    setModalOpen(true);
  };

  const openEdit = (c: CustomerProfile) => {
    setEditingId(c.customerId);
    setFullName(c.fullName);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setDistrict(c.district);
    setVillage(c.village);
    setRegency(c.regency);
    setProvince(c.province);
    setPostalCode(c.postalCode);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim()) return;
    setSaving(true);
    try {
      await onSaveCustomer(
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          district: district.trim(),
          village: village.trim(),
          regency: regency.trim(),
          province: province.trim(),
          postalCode: postalCode.trim(),
        },
        editingId
      );
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Data Pelanggan
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Direktori kontak WhatsApp, alamat pengiriman, dan total riwayat belanja pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Pelanggan</span>
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, nomor WhatsApp, desa, atau kecamatan..."
            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-9 pr-3 text-xs focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Kontak</th>
                <th className="px-4 py-3">Alamat</th>
                <th className="px-4 py-3 text-right">Order</th>
                <th className="px-4 py-3 text-right">Total Belanja</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                    Belum ada data pelanggan.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.customerId} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-950">{c.fullName}</div>
                      <div className="font-mono text-[10px] text-zinc-400">{c.customerId}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono text-zinc-800">{c.phone}</div>
                      {c.email && <div className="text-[11px] text-zinc-500">{c.email}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-xs truncate text-zinc-700">{c.address}</div>
                      <div className="text-[11px] text-zinc-500">
                        {[c.village, c.district, c.regency].filter(Boolean).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-800 tabular-nums">
                      {c.totalOrders}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-zinc-950 tabular-nums whitespace-nowrap">
                      {formatRupiah(c.totalSpent)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <a
                          href={`https://wa.me/${c.phone.replace(/^0/, '62').replace(/[^\d]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-emerald-600 hover:bg-emerald-50"
                          aria-label={`Chat WhatsApp ${c.fullName}`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100"
                          aria-label={`Edit ${c.fullName}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteCustomer(c.customerId)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Hapus ${c.fullName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
              <h2 className="text-xl font-bold text-zinc-950">
                {editingId ? 'Edit Pelanggan' : 'Tambah Pelanggan'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5 p-6 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Nama Lengkap *</label>
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">No. WhatsApp *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-zinc-700">Alamat Lengkap *</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 p-3"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Desa</label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Kecamatan</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-zinc-700">Kode Pos</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-lg border border-zinc-300 px-4 font-semibold text-zinc-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-lg bg-zinc-950 px-5 font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
