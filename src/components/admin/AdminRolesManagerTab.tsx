import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdminRole,
  AppLanguage,
  ManagedAdminAccount,
  StoreProfile,
} from '../../types/shop';
import {
  approveManagedAdminAccount,
  createManagedAdminAccount,
  deleteManagedAdminAccount,
  fetchManagedAdminAccounts,
  updateManagedAdminAccount,
} from '../../services/adminAuthService';

interface AdminRolesManagerTabProps {
  language: AppLanguage;
  currentRole: AdminRole;
  stores: StoreProfile[];
  onImpersonateShopOwner: (owner: ManagedAdminAccount, initialTab?: 'orders' | 'stores' | 'payments' | 'chats') => void;
}

export const AdminRolesManagerTab: React.FC<AdminRolesManagerTabProps> = ({
  currentRole,
  stores,
  onImpersonateShopOwner,
}) => {
  const isSuperAdmin = currentRole === 'super_admin';
  const [accounts, setAccounts] = useState<ManagedAdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create new account modal/form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAdminId, setNewAdminId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [newRole, setNewRole] = useState<'admin' | 'shop_owner'>('shop_owner');
  const [newStoreId, setNewStoreId] = useState<string>(stores[0]?.id || '');
  const [creating, setCreating] = useState(false);

  // Super Admin approval modal state
  const [approvingAccount, setApprovingAccount] = useState<ManagedAdminAccount | null>(null);
  const [superAdminPass, setSuperAdminPass] = useState('');
  const [approvingBusy, setApprovingBusy] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);

  // Edit account modal state (Super Admin only)
  const [editingAccount, setEditingAccount] = useState<ManagedAdminAccount | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAdminId, setEditAdminId] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'shop_owner'>('shop_owner');
  const [editStoreId, setEditStoreId] = useState('');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Confirm delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchManagedAdminAccounts();
      setAccounts(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายชื่อผู้ดูแลระบบได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    if (!newStoreId && stores[0]?.id) {
      setNewStoreId(stores[0].id);
    }
  }, [stores, newStoreId]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setCreating(true);
    try {
      const selectedStore = stores.find((s) => s.id === newStoreId);
      const created = await createManagedAdminAccount({
        displayName: newDisplayName.trim(),
        phone: newPhone.trim(),
        adminId: newAdminId.trim(),
        password: newPassword.trim(),
        role: newRole,
        storeId: newRole === 'shop_owner' ? newStoreId : undefined,
        storeName: newRole === 'shop_owner' ? selectedStore?.name : undefined,
      });
      setAccounts((prev) => {
        const superAcc = prev.find((a) => a.isSuperAdmin);
        const others = prev.filter((a) => !a.isSuperAdmin);
        return superAcc ? [superAcc, created, ...others] : [created, ...others];
      });
      setShowCreateForm(false);
      setNewDisplayName('');
      setNewPhone('');
      setNewAdminId('');
      setNewPassword('');
      setFeedback(
        `เพิ่มบัญชี "${created.displayName}" แล้ว — สถานะ: รอแอดมินหลัก (Super Admin) กดยืนยันอนุมัติสิทธิ์ก่อนเข้าใช้งาน`
      );
      if (isSuperAdmin) {
        setApprovingAccount(created);
        setSuperAdminPass('');
        setApproveError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถสร้างบัญชีได้');
    } finally {
      setCreating(false);
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingAccount) return;
    setApproveError(null);
    setApprovingBusy(true);
    try {
      const updated = await approveManagedAdminAccount(
        approvingAccount.id,
        superAdminPass.trim()
      );
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === updated.id ? updated : acc))
      );
      setApprovingAccount(null);
      setSuperAdminPass('');
      setFeedback(
        `แอดมินหลักอนุมัติสิทธิ์ให้ "${updated.displayName}" เรียบร้อยแล้ว สามารถเข้าสู่ระบบได้ทันที`
      );
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'รหัสผ่านแอดมินหลักไม่ถูกต้อง');
    } finally {
      setApprovingBusy(false);
    }
  };

  const openEditModal = (acc: ManagedAdminAccount) => {
    setEditingAccount(acc);
    setEditDisplayName(acc.displayName);
    setEditPhone(acc.phone);
    setEditAdminId(acc.adminId);
    setEditRole(acc.role === 'shop_owner' ? 'shop_owner' : 'admin');
    setEditStoreId(acc.storeId || stores[0]?.id || '');
    setEditStatus(acc.status === 'suspended' ? 'suspended' : 'active');
    setEditNewPassword('');
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditError(null);
    setSavingEdit(true);
    try {
      const selectedStore = stores.find((s) => s.id === editStoreId);
      const updated = await updateManagedAdminAccount(editingAccount.id, {
        displayName: editDisplayName.trim(),
        phone: editPhone.trim(),
        adminId: editAdminId.trim(),
        role: editRole,
        storeId: editRole === 'shop_owner' ? editStoreId : undefined,
        storeName: editRole === 'shop_owner' ? selectedStore?.name : undefined,
        status: editingAccount.status === 'pending_approval' ? undefined : editStatus,
        newPassword: editNewPassword.trim() || undefined,
      });
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === updated.id ? updated : acc))
      );
      setEditingAccount(null);
      setFeedback(`อัปเดตข้อมูลบัญชี "${updated.displayName}" เรียบร้อยแล้ว`);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกการแก้ไขได้');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    setError(null);
    try {
      await deleteManagedAdminAccount(id);
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      setConfirmDeleteId(null);
      setFeedback('ลบบัญชีออกจากระบบเรียบร้อยแล้ว');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถลบบัญชีได้');
    }
  };

  const pendingAccounts = accounts.filter((a) => a.status === 'pending_approval');
  const activeOrSuspendedAccounts = accounts.filter((a) => a.status !== 'pending_approval');

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                จัดการแอดมิน และสิทธิ์เจ้าของร้าน (RBAC)
              </h2>
              <p className="text-xs text-slate-500">
                แบ่งสิทธิ์ชัดเจนระหว่างตำแหน่งแอดมิน (สิทธิ์เต็ม) และเจ้าของร้าน (จัดการเฉพาะร้านตนเอง) · ทุกบัญชีใหม่ต้องได้รับอนุมัติจากแอดมินหลักก่อนใช้งาน
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setError(null);
            setFeedback(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showCreateForm ? 'ปิดฟอร์มเพิ่มบัญชี' : 'เพิ่มแอดมิน / เจ้าของร้านใหม่'}</span>
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create New Account Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAccount}
          className="bg-[#F5FAFF] border border-sky-200 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-600" />
              <span>เพิ่มบัญชีผู้ดูแล / เจ้าของร้านใหม่ (ต้องรออนุมัติจากแอดมินหลัก)</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setNewRole('admin')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                newRole === 'admin'
                  ? 'border-sky-600 bg-white shadow-xs'
                  : 'border-sky-100 bg-white/60 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-900">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <span>ตำแหน่งแอดมิน (Admin)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                สิทธิ์เทียบเท่าแอดมินหลัก จัดการร้านค้า ออเดอร์ ลูกค้า แชต และรายรับ-รายจ่ายได้ทั้งหมด
              </p>
            </button>

            <button
              type="button"
              onClick={() => setNewRole('shop_owner')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                newRole === 'shop_owner'
                  ? 'border-amber-500 bg-white shadow-xs'
                  : 'border-sky-100 bg-white/60 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-900">
                <Store className="w-4 h-4 text-amber-600" />
                <span>ตำแหน่งเจ้าของร้าน (Shop Owner)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                จัดการเฉพาะร้านตนเอง: ยืนยัน/ยกเลิกออเดอร์, เพิ่ม/แก้/ลบสินค้า (ห้ามลบร้านค้า), ดูรายรับ-รายจ่ายร้าน, และแชตเฉพาะลูกค้าของร้านตนเอง
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">ชื่อผู้ใช้งาน *</label>
              <input
                type="text"
                required
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="เช่น คุณสมชาย (เจ้าของร้าน)"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">เบอร์โทรศัพท์ *</label>
              <input
                type="tel"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="020xxxxxxxx"
                className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                {newRole === 'shop_owner' ? 'รหัสประจำตัวเจ้าของร้าน (ID) *' : 'Admin ID *'}
              </label>
              <input
                type="text"
                required
                value={newAdminId}
                onChange={(e) => setNewAdminId(e.target.value)}
                placeholder={newRole === 'shop_owner' ? 'SHOP-01' : 'Admin-02'}
                className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">รหัสผ่านเริ่มต้น *</label>
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="อย่างน้อย 4 ตัวอักษร"
                  className="w-full pl-3 pr-9 py-2 text-xs sm:text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {newRole === 'shop_owner' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                เลือกร้านค้าที่รับผิดชอบ *
              </label>
              <select
                required
                value={newStoreId}
                onChange={(e) => setNewStoreId(e.target.value)}
                className="w-full sm:max-w-md px-3 py-2 text-xs sm:text-sm bg-white border border-amber-300 rounded-xl focus:outline-none focus:border-amber-500 font-semibold text-slate-800"
              >
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-100">
            <p className="text-[11px] text-amber-800 font-medium flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>บัญชีที่เพิ่มใหม่จะยังไม่สามารถใช้งานได้ จนกว่าแอดมินหลัก (Super Admin) จะยืนยันอนุมัติสิทธิ์</span>
            </p>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold shrink-0"
            >
              {creating ? 'กำลังบันทึก...' : 'สร้างบัญชี (ส่งขออนุมัติ)'}
            </button>
          </div>
        </form>
      )}

      {/* Pending Super Admin Approval Queue */}
      {pendingAccounts.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>รายการรอยืนยันอนุมัติสิทธิ์จากแอดมินหลัก ({pendingAccounts.length})</span>
          </div>
          <div className="space-y-2.5">
            {pendingAccounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{acc.displayName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        acc.role === 'shop_owner'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {acc.role === 'shop_owner' ? 'เจ้าของร้าน' : 'แอดมิน'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold">
                      รอแอดมินหลักอนุมัติ
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    ID: {acc.adminId} · โทร: {acc.phone}
                    {acc.storeName ? ` · ร้าน: ${acc.storeName}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {isSuperAdmin ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setApprovingAccount(acc);
                          setSuperAdminPass('');
                          setApproveError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>ยืนยันอนุมัติสิทธิ์ (Super Admin)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc.id)}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                      >
                        ปฏิเสธ / ลบ
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-800">
                      รอแอดมินหลัก (Super Admin) เข้ายืนยัน
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active & Managed Accounts List */}
      <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#F4FAFF] border-b border-sky-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-sky-950">
            รายชื่อบัญชีผู้ดูแลระบบและเจ้าของร้าน ({activeOrSuspendedAccounts.length})
          </h3>
          {loading && <span className="text-xs text-slate-400">กำลังโหลด...</span>}
        </div>

        <div className="divide-y divide-slate-100">
          {activeOrSuspendedAccounts.map((acc) => {
            const isOwnerRole = acc.role === 'shop_owner';
            return (
              <div
                key={acc.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">
                      {acc.displayName}
                    </span>
                    {acc.isSuperAdmin ? (
                      <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                        Super Admin (แอดมินหลัก)
                      </span>
                    ) : isOwnerRole ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                        เจ้าของร้าน (Shop Owner)
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
                        แอดมิน (Admin)
                      </span>
                    )}
                    {acc.status === 'suspended' ? (
                      <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                        ระงับชั่วคราว
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        ใช้งานได้
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    ID: <strong className="text-slate-700">{acc.adminId}</strong> · โทร:{' '}
                    <strong className="text-slate-700">{acc.phone}</strong>
                    {isOwnerRole && (
                      <>
                        {' '}
                        · ร้านค้า:{' '}
                        <strong className="text-amber-800">
                          {acc.storeName || acc.storeId || '-'}
                        </strong>
                      </>
                    )}
                  </p>
                </div>

                {!acc.isSuperAdmin && isSuperAdmin && (
                  <div className="flex flex-wrap items-center gap-2">
                    {isOwnerRole && acc.storeId && (
                      <>
                        <button
                          type="button"
                          onClick={() => onImpersonateShopOwner(acc, 'orders')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>เข้าควบคุมบัญชี (Login as)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onImpersonateShopOwner(acc, 'payments')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>จัดการรายรับ-รายจ่ายร้าน</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>แก้ไขข้อมูล / รหัสผ่าน</span>
                    </button>

                    {confirmDeleteId === acc.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteAccount(acc.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                        >
                          ยืนยันลบ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                        title="ลบบัญชี"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Super Admin Explicit Approval Confirmation Modal */}
      {approvingAccount && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setApprovingAccount(null)}
        >
          <form
            onSubmit={handleApproveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl border border-sky-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    ยืนยันอนุมัติสิทธิ์โดยแอดมินหลัก
                  </h4>
                  <p className="text-xs text-slate-500">
                    อนุมัติบัญชี: {approvingAccount.displayName} ({approvingAccount.role === 'shop_owner' ? 'เจ้าของร้าน' : 'แอดมิน'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApprovingAccount(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p>
                <span className="text-slate-500">ID:</span>{' '}
                <strong className="font-mono-tabular">{approvingAccount.adminId}</strong>
              </p>
              <p>
                <span className="text-slate-500">เบอร์โทร:</span>{' '}
                <strong className="font-mono-tabular">{approvingAccount.phone}</strong>
              </p>
              {approvingAccount.storeName && (
                <p>
                  <span className="text-slate-500">ร้านที่ดูแล:</span>{' '}
                  <strong className="text-amber-800">{approvingAccount.storeName}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                <span>กรอกรหัสผ่านแอดมินหลัก (Super Admin) เพื่อยืนยันอนุมัติ *</span>
              </label>
              <input
                type="password"
                required
                autoFocus
                value={superAdminPass}
                onChange={(e) => setSuperAdminPass(e.target.value)}
                placeholder="รหัสผ่านแอดมินหลัก"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {approveError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {approveError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApprovingAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={approvingBusy || !superAdminPass.trim()}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold"
              >
                {approvingBusy ? 'กำลังตรวจสอบ...' : 'ยืนยันอนุมัติสิทธิ์'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Super Admin Edit Account Modal */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setEditingAccount(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl border border-sky-200 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-sky-600" />
                <span>แก้ไขข้อมูลบัญชี: {editingAccount.displayName}</span>
              </h4>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ชื่อแสดงผล</label>
                <input
                  type="text"
                  required
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">เบอร์โทรศัพท์</label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">รหัส ID</label>
                <input
                  type="text"
                  required
                  value={editAdminId}
                  onChange={(e) => setEditAdminId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ตำแหน่ง</label>
                <select
                  value={editRole}
                  onChange={(e) =>
                    setEditRole(e.target.value === 'shop_owner' ? 'shop_owner' : 'admin')
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl bg-white"
                >
                  <option value="admin">ตำแหน่งแอดมิน (Admin)</option>
                  <option value="shop_owner">ตำแหน่งเจ้าของร้าน (Shop Owner)</option>
                </select>
              </div>
            </div>

            {editRole === 'shop_owner' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ร้านค้าที่ดูแล</label>
                <select
                  value={editStoreId}
                  onChange={(e) => setEditStoreId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-amber-300 rounded-xl bg-white"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {editingAccount.status !== 'pending_approval' && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">สถานะบัญชี</label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value === 'suspended' ? 'suspended' : 'active')
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl bg-white"
                  >
                    <option value="active">ใช้งานปกติ (Active)</option>
                    <option value="suspended">ระงับการใช้งาน (Suspended)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  ตั้งรหัสผ่านใหม่ (เว้นว่างหากไม่เปลี่ยน)
                </label>
                <input
                  type="password"
                  minLength={4}
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
            </div>

            {editError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-bold"
              >
                {savingEdit ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
