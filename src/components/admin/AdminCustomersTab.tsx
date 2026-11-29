import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  Phone,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerKycData,
  CustomerProfile,
  OrderRecord,
  SavedBankAccount,
} from '../../types/shop';
import { ADMIN_I18N } from '../../i18n/adminTranslations';
import { useCurrency } from '../../context/CurrencyContext';
import { LOGO_KYC_URL } from '../../data/brandLogos';

interface SheetCustomerRow {
  customerId: string;
  registeredAt: string;
  fullName: string;
  phone: string;
  otpStatus: string;
}

interface AdminCustomersTabProps {
  language: AppLanguage;
  customers: CustomerProfile[];
  sheetCustomers: SheetCustomerRow[];
  orders: OrderRecord[];
  onResetCustomerPassword: (customerId: string, newPassword: string) => void;
  onInspectCustomerOrders: (searchValue: string) => void;
  onAdminUpdateCustomerKyc?: (
    customerId: string,
    nextKyc: CustomerKycData,
    nextBankAccounts: SavedBankAccount[]
  ) => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  language,
  customers,
  sheetCustomers,
  orders,
  onResetCustomerPassword,
  onInspectCustomerOrders,
  onAdminUpdateCustomerKyc,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState('');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPassDraft, setNewPassDraft] = useState('');
  const [resetSuccessId, setResetSuccessId] = useState<string | null>(null);
  const [kycModalCustomer, setKycModalCustomer] = useState<CustomerProfile | null>(null);
  const [kycDraft, setKycDraft] = useState<CustomerKycData | null>(null);

  const mergedCustomers = useMemo(() => {
    const knownIds = new Set(customers.map((c) => c.customerId));
    const knownPhones = new Set(
      customers.map((c) => c.phone.replace(/\D/g, ''))
    );

    const sheetOnly: CustomerProfile[] = sheetCustomers
      .filter((sc) => {
        const cleanPhone = sc.phone.replace(/\D/g, '');
        return !knownIds.has(sc.customerId) && (!cleanPhone || !knownPhones.has(cleanPhone));
      })
      .map((sc) => ({
        customerId: sc.customerId,
        fullName: sc.fullName,
        phone: sc.phone,
        password: '',
        otpVerified: true,
        registeredAt: sc.registeredAt,
        addresses: [],
        bankAccounts: [],
      }));

    return [...customers, ...sheetOnly];
  }, [customers, sheetCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mergedCustomers;
    return mergedCustomers.filter((c) => {
      const bankMatch = (c.bankAccounts || []).some(
        (b) =>
          b.accountName.toLowerCase().includes(q) ||
          b.accountNumber.toLowerCase().includes(q) ||
          b.bankName.toLowerCase().includes(q)
      );
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.customerId.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        bankMatch
      );
    });
  }, [mergedCustomers, query]);

  const orderStatsByCustomer = useMemo(() => {
    const stats: Record<string, { count: number; totalSpent: number }> = {};
    orders.forEach((o) => {
      const key = o.customerId;
      if (!stats[key]) stats[key] = { count: 0, totalSpent: 0 };
      stats[key].count += 1;
      if (o.paymentStatus === 'ຈ່າຍແລ້ວ') {
        stats[key].totalSpent += o.total;
      }
    });
    return stats;
  }, [orders]);

  const handleConfirmResetPassword = (customerId: string) => {
    const trimmed = newPassDraft.trim();
    if (trimmed.length < 4) return;
    onResetCustomerPassword(customerId, trimmed);
    setResetTargetId(null);
    setNewPassDraft('');
    setResetSuccessId(customerId);
    window.setTimeout(() => setResetSuccessId(null), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Header & Search */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {t.customersTitle(mergedCustomers.length)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.customersSubtitle}
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.customersSearchPlaceholder}
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearchAria}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Customer Directory List */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white border border-sky-100 rounded-2xl p-10 text-center space-y-2">
          <User className="w-8 h-8 text-sky-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            {mergedCustomers.length === 0 ? t.noCustomersYet : t.noCustomersMatched}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FCFF] text-slate-600 border-b border-sky-100">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t.colProfileAccount}</th>
                  <th className="px-4 py-3 font-semibold">{t.colProfileId}</th>
                  <th className="px-4 py-3 font-semibold">{t.colCustomerPhone}</th>
                  <th className="px-4 py-3 font-semibold">{t.colAccountPassword}</th>
                  <th className="px-4 py-3 font-semibold">{t.colLinkedAccounts}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t.colOrdersSpent}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => {
                  const isRevealed = Boolean(revealedIds[customer.customerId]);
                  const stats = orderStatsByCustomer[customer.customerId] || {
                    count: 0,
                    totalSpent: 0,
                  };
                  const banks = customer.bankAccounts || [];
                  const isResetting = resetTargetId === customer.customerId;
                  const wasReset = resetSuccessId === customer.customerId;

                  return (
                    <tr key={customer.customerId} className="hover:bg-sky-50/30 align-top">
                      {/* Profile Avatar + Full Name + Registered Date */}
                      <td className="px-4 py-3.5 min-w-[190px]">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl border border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shrink-0">
                            {customer.avatarUrl ? (
                              <img
                                src={customer.avatarUrl}
                                alt={customer.fullName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-4 h-4 text-sky-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                title={
                                  customer.kyc?.status === 'verified'
                                    ? 'ຢືນຢັນຕົວຕົນແລ້ວ'
                                    : 'ຍັງບໍ່ຢືນຢັນຕົວຕົນ'
                                }
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  customer.kyc?.status === 'verified'
                                    ? 'bg-emerald-500'
                                    : 'bg-rose-500'
                                }`}
                              />
                              <p className="font-bold text-slate-900 truncate">
                                {customer.fullName}
                              </p>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono-tabular">
                              {t.registeredPrefix} {customer.registeredAt || '-'}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                  customer.kyc?.status === 'verified'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {customer.kyc?.status === 'verified'
                                  ? 'KYC ຢືນຢັນແລ້ວ'
                                  : 'ຍັງບໍ່ຢືນຢັນ KYC'}
                              </span>
                              {(customer.storeCreditBalance || 0) > 0 && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-bold font-mono-tabular">
                                  <Wallet className="w-2.5 h-2.5" />
                                  {formatPrice(customer.storeCreditBalance || 0)}
                                </span>
                              )}
                              {customer.kyc && onAdminUpdateCustomerKyc && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setKycModalCustomer(customer);
                                    setKycDraft({ ...customer.kyc! });
                                  }}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold cursor-pointer"
                                >
                                  <ShieldCheck className="w-2.5 h-2.5" />
                                  <span>ເບິ່ງ/ແກ້ໄຂ KYC</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        {customer.addresses && customer.addresses.length > 0 && (
                          <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1 truncate max-w-[230px]">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {customer.addresses[0].province} ·{' '}
                              {customer.addresses[0].shippingBranch}
                            </span>
                          </p>
                        )}
                      </td>

                      {/* Profile ID */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono-tabular font-bold text-sky-900">
                          {customer.customerId}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-slate-800">
                          <Phone className="w-3.5 h-3.5 text-sky-600" />
                          {customer.phone}
                        </span>
                      </td>

                      {/* Password (Masked by default + Reveal toggle + Reset Password) */}
                      <td className="px-4 py-3.5 min-w-[210px]">
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-tabular text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 min-w-[96px]">
                              {!customer.password
                                ? t.syncedFromSheet
                                : isRevealed
                                ? customer.password
                                : '••••••••'}
                            </span>

                            {customer.password && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedIds((prev) => ({
                                    ...prev,
                                    [customer.customerId]: !prev[customer.customerId],
                                  }))
                                }
                                title={isRevealed ? t.hidePasswordTitle : t.showPasswordTitle}
                                className="p-1.5 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg border border-slate-200"
                              >
                                {isRevealed ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(isResetting ? null : customer.customerId);
                                setNewPassDraft('');
                              }}
                              title={t.resetPasswordTitle}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg whitespace-nowrap"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>{t.resetPasswordBtn}</span>
                            </button>
                          </div>

                          {wasReset && (
                            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              {t.passwordUpdatedInline}
                            </p>
                          )}

                          {isResetting && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={newPassDraft}
                                onChange={(e) => setNewPassDraft(e.target.value)}
                                placeholder={t.newPasswordPlaceholder}
                                className="w-32 px-2 py-1 text-xs bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-sky-600"
                              />
                              <button
                                type="button"
                                disabled={newPassDraft.trim().length < 4}
                                onClick={() =>
                                  handleConfirmResetPassword(customer.customerId)
                                }
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 rounded-lg"
                              >
                                {t.saveBtn}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Linked Accounts (Bank Accounts linked to Profile) */}
                      <td className="px-4 py-3.5 min-w-[200px]">
                        {banks.length === 0 ? (
                          <span className="text-slate-400">{t.noLinkedBank}</span>
                        ) : (
                          <div className="space-y-1.5">
                            {banks.map((b) => (
                              <div
                                key={b.id}
                                className="text-[11px] bg-[#F8FCFF] border border-sky-100 rounded-lg px-2.5 py-1.5"
                              >
                                <p className="font-bold text-slate-800 flex items-center gap-1">
                                  <Building2 className="w-3 h-3 text-sky-600 shrink-0" />
                                  <span>{b.bankName}</span>
                                </p>
                                <p className="text-slate-700 truncate">{b.accountName}</p>
                                <p className="font-mono-tabular text-slate-500">
                                  {b.accountNumber}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Orders Count & Quick Inspect */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <p className="font-mono-tabular font-bold text-slate-900">
                          {stats.count} {t.ordersUnit}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-sky-800 mt-0.5">
                          {formatPrice(stats.totalSpent)}
                        </p>
                        {stats.count > 0 && (
                          <button
                            type="button"
                            onClick={() => onInspectCustomerOrders(customer.customerId)}
                            className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>{t.viewOrderHistoryBtn}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Admin KYC Inspection & Edit Modal */}
      {kycModalCustomer && kycDraft && onAdminUpdateCustomerKyc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setKycModalCustomer(null);
            setKycDraft(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-sky-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={LOGO_KYC_URL}
                    alt="KYC"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-lg font-bold text-sky-950 truncate">
                    ຂໍ້ມູນຢືນຢັນຕົວຕົນ (KYC) · {kycModalCustomer.customerId}
                  </h4>
                  <p className="text-xs text-slate-500">
                    ສະເພາະແອັດມິນເທົ່ານັ້ນທີ່ສາມາດແກ້ໄຂຂໍ້ມູນຢືນຢັນຕົວຕົນ ແລະ ບັນຊີທະນາຄານທີ່ຜູກໄວ້ໄດ້
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {kycDraft.docSelfiePhotoUrl && (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-600">
                    ຮູບຖືເອກະສານຢືນຢັນຕົວຕົນ
                  </p>
                  <img
                    src={kycDraft.docSelfiePhotoUrl}
                    alt="Document selfie"
                    className="w-full h-36 object-cover rounded-xl border border-sky-200"
                  />
                </div>
              )}
              {kycDraft.liveFacePhotoUrl && (
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-slate-600">
                    ຮູບສະແກນໃບໜ້າສົດ
                  </p>
                  <img
                    src={kycDraft.liveFacePhotoUrl}
                    alt="Live face scan"
                    className="w-full h-36 object-cover rounded-xl border border-sky-200"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ຊື່ ແລະ ນາມສະກຸນ</label>
                <input
                  type="text"
                  value={kycDraft.fullName}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, fullName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ເລກເອກະສານ</label>
                <input
                  type="text"
                  value={kycDraft.docNumber}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, docNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ທະນາຄານທີ່ຜູກ</label>
                <select
                  value={kycDraft.bankId}
                  onChange={(e) => {
                    const bankId = e.target.value as CustomerBankId;
                    const names: Record<CustomerBankId, string> = {
                      bcel_one: 'BCEL One',
                      ldb: 'LDB Bank',
                      jdb: 'JDB Bank',
                      indochina: 'Indochina Bank',
                    };
                    setKycDraft({
                      ...kycDraft,
                      bankId,
                      bankName: names[bankId],
                    });
                  }}
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl bg-white"
                >
                  <option value="bcel_one">BCEL One</option>
                  <option value="ldb">LDB Bank</option>
                  <option value="jdb">JDB Bank</option>
                  <option value="indochina">Indochina Bank</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ຊື່ບັນຊີທະນາຄານ</label>
                <input
                  type="text"
                  value={kycDraft.bankAccountName}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, bankAccountName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ເລກບັນຊີທະນາຄານ</label>
                <input
                  type="text"
                  value={kycDraft.bankAccountNumber}
                  onChange={(e) =>
                    setKycDraft({
                      ...kycDraft,
                      bankAccountNumber: e.target.value.replace(/\D/g, ''),
                    })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ປະເທດ / ສາສະໜາ</label>
                <input
                  type="text"
                  value={`${kycDraft.countryLabel} · ${kycDraft.religion}`}
                  readOnly
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-xl text-slate-600"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                ຍົກເລີກ
              </button>
              <button
                type="button"
                onClick={() => {
                  const lockedBank: SavedBankAccount = {
                    id: `kyc-bank-${kycModalCustomer.customerId}`,
                    bankId: kycDraft.bankId,
                    bankName: kycDraft.bankName,
                    accountName: kycDraft.bankAccountName,
                    accountNumber: kycDraft.bankAccountNumber,
                    createdAt: kycDraft.verifiedAt,
                    lockedByKyc: true,
                  };
                  onAdminUpdateCustomerKyc(
                    kycModalCustomer.customerId,
                    kycDraft,
                    [lockedBank]
                  );
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ບັນທຶກການແກ້ໄຂໂດຍແອັດມິນ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
