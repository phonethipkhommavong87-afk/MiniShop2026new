import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  KeyRound,
  MapPin,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
  UserPlus,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerKycData,
  CustomerProfile,
  OrderRecord,
  SavedAddress,
  SavedBankAccount,
} from '../../types/shop';
import { ADMIN_I18N } from '../../i18n/adminTranslations';
import { useCurrency } from '../../context/CurrencyContext';
import { LOGO_KYC_URL } from '../../data/brandLogos';
import { CUSTOMER_BANK_OPTIONS } from '../BankLogos';
import { compressImageFileToDataUrl } from '../../utils/safeImage';
import { ImageLightboxModal } from '../ImageLightboxModal';

interface SheetCustomerRow {
  customerId: string;
  registeredAt: string;
  fullName: string;
  phone: string;
  otpStatus: string;
}

export interface AdminCreateCustomerPayload {
  fullName: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  addresses?: SavedAddress[];
  bankAccounts?: SavedBankAccount[];
}

export interface AdminUpdateCustomerPayload {
  fullName?: string;
  phone?: string;
  avatarUrl?: string | null;
  addresses?: SavedAddress[];
  bankAccounts?: SavedBankAccount[];
  newPassword?: string;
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
  onApproveCustomerKyc?: (customerId: string) => void;
  onRejectCustomerKyc?: (customerId: string, reason: string) => void;
  onAdminCreateCustomer?: (payload: AdminCreateCustomerPayload) => Promise<void>;
  onAdminUpdateCustomer?: (
    customerId: string,
    payload: AdminUpdateCustomerPayload
  ) => Promise<void>;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  language,
  customers,
  sheetCustomers,
  orders,
  onResetCustomerPassword,
  onInspectCustomerOrders,
  onAdminUpdateCustomerKyc,
  onApproveCustomerKyc,
  onRejectCustomerKyc,
  onAdminCreateCustomer,
  onAdminUpdateCustomer,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState('');
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPassDraft, setNewPassDraft] = useState('');
  const [resetSuccessId, setResetSuccessId] = useState<string | null>(null);
  const [kycModalCustomer, setKycModalCustomer] = useState<CustomerProfile | null>(null);
  const [kycDraft, setKycDraft] = useState<CustomerKycData | null>(null);
  const [rejectTargetCustomer, setRejectTargetCustomer] = useState<CustomerProfile | null>(null);
  const [rejectReasonDraft, setRejectReasonDraft] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState('');
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);

  // Admin Create New Customer modal state
  const createAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [createFullName, setCreateFullName] = useState('');
  const [createPhone, setCreatePhone] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createAvatarUrl, setCreateAvatarUrl] = useState<string>('');
  const [createProvince, setCreateProvince] = useState('');
  const [createDistrict, setCreateDistrict] = useState('');
  const [createVillage, setCreateVillage] = useState('');
  const [createShippingBranch, setCreateShippingBranch] = useState('');
  const [createBankId, setCreateBankId] = useState<CustomerBankId>('bcel_one');
  const [createBankAccName, setCreateBankAccName] = useState('');
  const [createBankAccNumber, setCreateBankAccNumber] = useState('');
  const [createCustomerBusy, setCreateCustomerBusy] = useState(false);
  const [createCustomerError, setCreateCustomerError] = useState('');

  // Admin Edit Customer Full Profile modal state
  const editAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerProfile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null);
  const [editNewPassword, setEditNewPassword] = useState('');
  const [editAddresses, setEditAddresses] = useState<SavedAddress[]>([]);
  const [editHasBank, setEditHasBank] = useState(false);
  const [editBankId, setEditBankId] = useState<CustomerBankId>('bcel_one');
  const [editBankAccName, setEditBankAccName] = useState('');
  const [editBankAccNumber, setEditBankAccNumber] = useState('');
  const [editCustomerBusy, setEditCustomerBusy] = useState(false);
  const [editCustomerError, setEditCustomerError] = useState('');
  const [customerActionBanner, setCustomerActionBanner] = useState<string | null>(null);

  const openCreateCustomerModal = () => {
    setCreateFullName('');
    setCreatePhone('');
    setCreatePassword('');
    setCreateAvatarUrl('');
    setCreateProvince('');
    setCreateDistrict('');
    setCreateVillage('');
    setCreateShippingBranch('');
    setCreateBankId('bcel_one');
    setCreateBankAccName('');
    setCreateBankAccNumber('');
    setCreateCustomerError('');
    setShowCreateCustomerModal(true);
  };

  const handleSubmitCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminCreateCustomer) return;
    setCreateCustomerError('');
    const cleanName = createFullName.trim();
    const cleanPhone = createPhone.trim();
    const cleanPass = createPassword.trim();
    if (!cleanName) {
      setCreateCustomerError('กรุณากรอกชื่อ-นามสกุลลูกค้า');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 6) {
      setCreateCustomerError('กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้องอย่างน้อย 6 หลัก');
      return;
    }
    if (cleanPass.length < 4) {
      setCreateCustomerError('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร');
      return;
    }

    const addresses: SavedAddress[] = [];
    if (createProvince.trim() || createShippingBranch.trim() || createVillage.trim()) {
      addresses.push({
        id: `addr-${Date.now()}`,
        label: 'ที่อยู่หลัก',
        province: createProvince.trim() || 'Vientiane',
        district: createDistrict.trim() || undefined,
        village: createVillage.trim() || undefined,
        shippingBranch:
          createShippingBranch.trim() ||
          [createVillage.trim(), createDistrict.trim(), createProvince.trim()]
            .filter(Boolean)
            .join(', ') ||
          'สาขาหลัก',
      });
    }

    const bankAccounts: SavedBankAccount[] = [];
    if (createBankAccName.trim() && createBankAccNumber.replace(/\D/g, '').length >= 6) {
      const bankOpt =
        CUSTOMER_BANK_OPTIONS.find((b) => b.id === createBankId) ||
        CUSTOMER_BANK_OPTIONS[0];
      bankAccounts.push({
        id: `bank-${Date.now()}`,
        bankId: bankOpt.id,
        bankName: bankOpt.shortName,
        accountName: createBankAccName.trim(),
        accountNumber: createBankAccNumber.replace(/\D/g, ''),
        createdAt: new Date().toLocaleString('lo-LA'),
      });
    }

    setCreateCustomerBusy(true);
    try {
      await onAdminCreateCustomer({
        fullName: cleanName,
        phone: cleanPhone,
        password: cleanPass,
        avatarUrl: createAvatarUrl || undefined,
        addresses,
        bankAccounts,
      });
      setShowCreateCustomerModal(false);
      setCustomerActionBanner(`ลงทะเบียนลูกค้า "${cleanName}" สำเร็จแล้ว`);
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } catch (err) {
      setCreateCustomerError(
        err instanceof Error ? err.message : 'ไม่สามารถลงทะเบียนลูกค้าใหม่ได้'
      );
    } finally {
      setCreateCustomerBusy(false);
    }
  };

  const openEditCustomerModal = (customer: CustomerProfile) => {
    setEditingCustomer(customer);
    setEditFullName(customer.fullName || '');
    setEditPhone(customer.phone || '');
    setEditAvatarUrl(customer.avatarUrl || null);
    setEditNewPassword('');
    setEditAddresses(
      Array.isArray(customer.addresses)
        ? customer.addresses.map((a) => ({ ...a }))
        : []
    );
    const primaryBank = customer.bankAccounts?.[0];
    if (primaryBank) {
      setEditHasBank(true);
      setEditBankId(primaryBank.bankId || 'bcel_one');
      setEditBankAccName(primaryBank.accountName || '');
      setEditBankAccNumber(primaryBank.accountNumber || '');
    } else {
      setEditHasBank(false);
      setEditBankId('bcel_one');
      setEditBankAccName('');
      setEditBankAccNumber('');
    }
    setEditCustomerError('');
  };

  const handleSubmitEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !onAdminUpdateCustomer) return;
    setEditCustomerError('');

    const cleanName = editFullName.trim();
    const cleanPhone = editPhone.trim();
    const cleanPass = editNewPassword.trim();
    if (!cleanName) {
      setEditCustomerError('กรุณากรอกชื่อ-นามสกุลลูกค้า');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 6) {
      setEditCustomerError('กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้องอย่างน้อย 6 หลัก');
      return;
    }
    if (cleanPass && cleanPass.length < 4) {
      setEditCustomerError('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร');
      return;
    }

    const sanitizedAddresses: SavedAddress[] = editAddresses
      .filter((a) => a.province.trim() || a.shippingBranch.trim() || (a.village || '').trim())
      .slice(0, 3)
      .map((a, idx) => ({
        ...a,
        id: a.id || `addr-${Date.now()}-${idx}`,
        label: a.label?.trim() || `ที่อยู่ ${idx + 1}`,
        province: a.province?.trim() || 'Vientiane',
        shippingBranch: a.shippingBranch?.trim() || a.province?.trim() || '-',
      }));

    let nextBanks: SavedBankAccount[] = [];
    if (editHasBank) {
      const cleanAccName = editBankAccName.trim();
      const cleanAccNum = editBankAccNumber.replace(/\D/g, '');
      if (!cleanAccName || cleanAccNum.length < 6) {
        setEditCustomerError('กรุณากรอกชื่อบัญชีและเลขบัญชีธนาคาร (อย่างน้อย 6 หลัก) หรือยกเลิกการผูกบัญชี');
        return;
      }
      const bankOpt =
        CUSTOMER_BANK_OPTIONS.find((b) => b.id === editBankId) ||
        CUSTOMER_BANK_OPTIONS[0];
      nextBanks = [
        {
          id: editingCustomer.bankAccounts?.[0]?.id || `bank-${editingCustomer.customerId}`,
          bankId: bankOpt.id,
          bankName: bankOpt.shortName,
          accountName: cleanAccName,
          accountNumber: cleanAccNum,
          createdAt:
            editingCustomer.bankAccounts?.[0]?.createdAt ||
            new Date().toLocaleString('lo-LA'),
          lockedByKyc: editingCustomer.bankAccounts?.[0]?.lockedByKyc,
        },
      ];
    }

    setEditCustomerBusy(true);
    try {
      await onAdminUpdateCustomer(editingCustomer.customerId, {
        fullName: cleanName,
        phone: cleanPhone,
        avatarUrl: editAvatarUrl,
        addresses: sanitizedAddresses,
        bankAccounts: nextBanks,
        newPassword: cleanPass || undefined,
      });
      setEditingCustomer(null);
      setCustomerActionBanner(`บันทึกการแก้ไขข้อมูลลูกค้า "${cleanName}" สำเร็จแล้ว`);
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } catch (err) {
      setEditCustomerError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกการแก้ไขข้อมูลลูกค้าได้'
      );
    } finally {
      setEditCustomerBusy(false);
    }
  };

  const kycUi = useMemo(() => {
    if (language === 'th') {
      return {
        queueTitle: 'รายการคำขอยืนยันตัวตน (KYC) รออนุมัติ',
        queueSubtitle: 'ตรวจสอบเอกสารและรูปใบหน้าให้ครบถ้วนก่อนกดอนุมัติ หรือกดปฏิเสธพร้อมระบุเหตุผลส่งไปยังกล่องแจ้งเตือนลูกค้า',
        pendingBadge: 'รอตรวจสอบอนุมัติ',
        verifiedBadge: 'KYC อนุมัติแล้ว',
        rejectedBadge: 'ถูกปฏิเสธ KYC',
        unverifiedBadge: 'ยังไม่ยืนยัน KYC',
        approveBtn: 'อนุมัติ KYC',
        rejectBtn: 'ปฏิเสธ (ระบุเหตุผล)',
        submittedLabel: 'ส่งคำขอเมื่อ',
        docSelfieLabel: 'รูปถ่ายคู่เอกสาร',
        liveFaceLabel: 'รูปสแกนใบหน้าสด',
        rejectModalTitle: 'ปฏิเสธคำขอยืนยันตัวตน (KYC)',
        rejectModalSubtitle: 'กรุณาระบุเหตุผลหรือสิ่งที่ลูกค้าต้องแก้ไข ข้อความนี้จะส่งเข้ากล่องแจ้งเตือนของลูกค้าทันที',
        quickReasonsLabel: 'เลือกเหตุผลด่วน:',
        quickReasons: [
          'รูปถ่ายเอกสารไม่ชัดเจน กรุณาถ่ายใหม่ในที่สว่าง',
          'ชื่อ-นามสกุลหรือเลขเอกสารไม่ตรงกับข้อมูลที่กรอก',
          'รูปสแกนใบหน้าไม่ตรงกับรูปบนเอกสารยืนยันตัวตน',
          'ชื่อบัญชีหรือเลขบัญชีธนาคารไม่ตรงกับชื่อผู้ยืนยันตัวตน',
        ],
        commentLabel: 'เหตุผล / คำแนะนำสำหรับลูกค้า *',
        commentPlaceholder: 'พิมพ์เหตุผลที่ปฏิเสธ เช่น เอกสารเบลอไม่เห็นเลขบัตร หรือ ข้อมูลไม่ตรงกัน...',
        commentRequiredErr: 'กรุณากรอกเหตุผลที่ปฏิเสธเพื่อให้ลูกค้าทราบและนำไปแก้ไขได้ถูกต้อง',
        confirmRejectBtn: 'ยืนยันปฏิเสธและส่งแจ้งเตือนลูกค้า',
        cancelBtn: 'ยกเลิก',
        lastRejectReason: 'เหตุผลที่ปฏิเสธล่าสุด:',
      };
    }
    if (language === 'en') {
      return {
        queueTitle: 'Pending KYC Verification Requests',
        queueSubtitle: 'Review identity documents and live face photos before approving, or reject with a reason sent directly to customer notifications.',
        pendingBadge: 'Pending Approval',
        verifiedBadge: 'KYC Verified',
        rejectedBadge: 'KYC Rejected',
        unverifiedBadge: 'Unverified KYC',
        approveBtn: 'Approve KYC',
        rejectBtn: 'Reject with Reason',
        submittedLabel: 'Submitted',
        docSelfieLabel: 'Document Selfie',
        liveFaceLabel: 'Live Face Scan',
        rejectModalTitle: 'Reject KYC Request',
        rejectModalSubtitle: 'Enter a clear rejection reason. This comment will be delivered directly to the customer notification inbox.',
        quickReasonsLabel: 'Quick reasons:',
        quickReasons: [
          'Document photo is blurry or unreadable — please retake in bright lighting',
          'Full name or document number does not match the ID card',
          'Live face scan does not match the identity document',
          'Bank account name/number does not match the applicant',
        ],
        commentLabel: 'Rejection Reason / Comment for Customer *',
        commentPlaceholder: 'Enter reason for rejection (e.g., blurry document, mismatched name)...',
        commentRequiredErr: 'Please enter a rejection reason so the customer knows what to fix.',
        confirmRejectBtn: 'Confirm Reject & Notify Customer',
        cancelBtn: 'Cancel',
        lastRejectReason: 'Last rejection reason:',
      };
    }
    if (language === 'zh') {
      return {
        queueTitle: '待审核实名认证 (KYC) 列表',
        queueSubtitle: '请核对证件照与人脸识别照片后批准，或拒绝并填写原因发送至客户通知箱。',
        pendingBadge: '待审核',
        verifiedBadge: 'KYC 已通过',
        rejectedBadge: 'KYC 已拒绝',
        unverifiedBadge: '未认证 KYC',
        approveBtn: '批准 KYC',
        rejectBtn: '拒绝并填写原因',
        submittedLabel: '提交时间',
        docSelfieLabel: '手持证件照',
        liveFaceLabel: '实时人脸照片',
        rejectModalTitle: '拒绝实名认证 (KYC)',
        rejectModalSubtitle: '请填写拒绝原因，系统将立即发送至客户通知箱以便其修改重交。',
        quickReasonsLabel: '快捷原因：',
        quickReasons: [
          '证件照片模糊不清，请在光线充足处重新拍摄',
          '填写的姓名或证件号码与证件不一致',
          '人脸照片与身份证件照片不匹配',
          '银行账户姓名或账号与申请人信息不一致',
        ],
        commentLabel: '拒绝原因 / 给客户的修改说明 *',
        commentPlaceholder: '请输入拒绝原因...',
        commentRequiredErr: '请填写拒绝原因以便客户修改。',
        confirmRejectBtn: '确认拒绝并通知客户',
        cancelBtn: '取消',
        lastRejectReason: '上次拒绝原因：',
      };
    }
    return {
      queueTitle: 'ລາຍການຄຳຂໍຢືນຢັນຕົວຕົນ (KYC) ລໍຖ້າອະນຸມັດ',
      queueSubtitle: 'ກວດສອບເອກະສານ ແລະ ຮູບໃບໜ້າໃຫ້ຄົບຖ້ວນກ່ອນກົດອະນຸມັດ ຫຼື ກົດປະຕິເສດພ້ອມລະບຸເຫດຜົນສົ່ງໄປຍັງກ່ອງແຈ້ງເຕືອນລູກຄ້າ',
      pendingBadge: 'ລໍຖ້າກວດສອບອະນຸມັດ',
      verifiedBadge: 'KYC ອະນຸມັດແລ້ວ',
      rejectedBadge: 'ຖືກປະຕິເສດ KYC',
      unverifiedBadge: 'ຍັງບໍ່ຢືນຢັນ KYC',
      approveBtn: 'ອະນຸມັດ KYC',
      rejectBtn: 'ປະຕິເສດ (ລະບຸເຫດຜົນ)',
      submittedLabel: 'ສົ່ງຄຳຂໍເມື່ອ',
      docSelfieLabel: 'ຮູບຖືເອກະສານ',
      liveFaceLabel: 'ຮູບສະແກນໃບໜ້າສົດ',
      rejectModalTitle: 'ປະຕິເສດຄຳຂໍຢືນຢັນຕົວຕົນ (KYC)',
      rejectModalSubtitle: 'ກະລຸນາລະບຸເຫດຜົນ ຫຼື ສິ່ງທີ່ລູກຄ້າຕ້ອງແກ້ໄຂ ຂໍ້ຄວາມນີ້ຈະສົ່ງເຂົ້າກ່ອງແຈ້ງເຕືອນຂອງລູກຄ້າທັນທີ',
      quickReasonsLabel: 'ເລືອກເຫດຜົນດ່ວນ:',
      quickReasons: [
        'ເອກະສານບໍ່ຊັດເຈນ ກະລຸນາຖ່າຍໃໝ່ໃນບ່ອນທີ່ມີແສງສະຫວ່າງພຽງພໍ',
        'ຊື່-ນາມສະກຸນ ຫຼື ເລກເອກະສານບໍ່ກົງກັບຂໍ້ມູນທີ່ປ້ອນ',
        'ຮູບສະແກນໃບໜ້າບໍ່ກົງກັບຮູບເທິງເອກະສານຢືນຢັນຕົວຕົນ',
        'ຂໍ້ມູນບັນຊີທະນາຄານບໍ່ກົງກັບຊື່ຜູ້ຢືນຢັນຕົວຕົນ',
      ],
      commentLabel: 'ເຫດຜົນ / ຄຳແນະນຳສຳລັບລູກຄ້າ *',
      commentPlaceholder: 'ພິມເຫດຜົນທີ່ປະຕິເສດ ເຊັ່ນ ເອກະສານບໍ່ຊັດເຈນ ຫຼື ຂໍ້ມູນບໍ່ກົງກັນ...',
      commentRequiredErr: 'ກະລຸນາປ້ອນເຫດຜົນທີ່ປະຕິເສດ ເພື່ອໃຫ້ລູກຄ້າຮັບຊາບ ແລະ ນຳໄປແກ້ໄຂໄດ້ຖືກຕ້ອງ',
      confirmRejectBtn: 'ຢືນຢັນປະຕິເສດ ແລະ ສົ່ງແຈ້ງເຕືອນລູກຄ້າ',
      cancelBtn: 'ຍົກເລີກ',
      lastRejectReason: 'ເຫດຜົນທີ່ປະຕິເສດຫຼ້າສຸດ:',
    };
  }, [language]);

  const pendingKycCustomers = useMemo(
    () => customers.filter((c) => c.kyc?.status === 'pending'),
    [customers]
  );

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

  const handleConfirmRejectKyc = () => {
    if (!rejectTargetCustomer || !onRejectCustomerKyc) return;
    const trimmed = rejectReasonDraft.trim();
    if (!trimmed) {
      setRejectReasonError(kycUi.commentRequiredErr);
      return;
    }
    onRejectCustomerKyc(rejectTargetCustomer.customerId, trimmed);
    setRejectTargetCustomer(null);
    setRejectReasonDraft('');
    setRejectReasonError('');
  };

  return (
    <div className="space-y-5">
      {/* Pending KYC Approval Queue */}
      {pendingKycCustomers.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF5] to-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-200/80">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs animate-pulse">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-amber-950 flex flex-wrap items-center gap-2">
                  <span>{kycUi.queueTitle}</span>
                  <span className="font-mono-tabular text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-500 text-white">
                    {pendingKycCustomers.length}
                  </span>
                </h3>
                <p className="text-xs text-amber-900/85 mt-0.5">
                  {kycUi.queueSubtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {pendingKycCustomers.map((customer) => {
              const kyc = customer.kyc!;
              return (
                <div
                  key={`pending-kyc-${customer.customerId}`}
                  className="bg-white rounded-2xl border border-amber-200 p-4 space-y-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {kyc.fullName || customer.fullName}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200">
                          {customer.customerId}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>{kycUi.pendingBadge}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-mono-tabular mt-1">
                        {customer.phone} · {kyc.countryLabel} · {kyc.docType.toUpperCase()} {kyc.docNumber}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {kyc.bankName}: <strong>{kyc.bankAccountName}</strong> ({kyc.bankAccountNumber})
                      </p>
                      {(kyc.submittedAt || kyc.verifiedAt) && (
                        <p className="text-[11px] text-amber-800 mt-0.5 font-mono-tabular">
                          {kycUi.submittedLabel}: {kyc.submittedAt || kyc.verifiedAt}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Document & Live Face Scan Preview */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {kyc.docSelfiePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomPhotoUrl(kyc.docSelfiePhotoUrl)}
                        className="group relative rounded-xl overflow-hidden border border-sky-200 text-left cursor-pointer"
                      >
                        <img
                          src={kyc.docSelfiePhotoUrl}
                          alt={kycUi.docSelfieLabel}
                          className="w-full h-32 object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                          {kycUi.docSelfieLabel}
                        </span>
                      </button>
                    )}
                    {kyc.liveFacePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomPhotoUrl(kyc.liveFacePhotoUrl)}
                        className="group relative rounded-xl overflow-hidden border border-sky-200 text-left cursor-pointer"
                      >
                        <img
                          src={kyc.liveFacePhotoUrl}
                          alt={kycUi.liveFaceLabel}
                          className="w-full h-32 object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                          {kycUi.liveFaceLabel}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Approve / Reject Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onApproveCustomerKyc && (
                      <button
                        type="button"
                        onClick={() => onApproveCustomerKyc(customer.customerId)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{kycUi.approveBtn}</span>
                      </button>
                    )}
                    {onRejectCustomerKyc && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTargetCustomer(customer);
                          setRejectReasonDraft('');
                          setRejectReasonError('');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border-2 border-rose-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{kycUi.rejectBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
          {onAdminCreateCustomer && (
            <button
              type="button"
              onClick={openCreateCustomerModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>ลงทะเบียนลูกค้าใหม่</span>
            </button>
          )}
        </div>

        {customerActionBanner && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{customerActionBanner}</span>
          </div>
        )}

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
                                    ? kycUi.verifiedBadge
                                    : customer.kyc?.status === 'pending'
                                    ? kycUi.pendingBadge
                                    : customer.kyc?.status === 'rejected'
                                    ? kycUi.rejectedBadge
                                    : kycUi.unverifiedBadge
                                }
                                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                  customer.kyc?.status === 'verified'
                                    ? 'bg-emerald-500'
                                    : customer.kyc?.status === 'pending'
                                    ? 'bg-amber-500 animate-pulse'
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
                                    : customer.kyc?.status === 'pending'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-300'
                                    : customer.kyc?.status === 'rejected'
                                    ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {customer.kyc?.status === 'verified'
                                  ? kycUi.verifiedBadge
                                  : customer.kyc?.status === 'pending'
                                  ? kycUi.pendingBadge
                                  : customer.kyc?.status === 'rejected'
                                  ? kycUi.rejectedBadge
                                  : kycUi.unverifiedBadge}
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
                            {customer.kyc?.status === 'rejected' &&
                              customer.kyc.rejectionReason && (
                                <p className="text-[10px] text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2 py-1 mt-1 line-clamp-2">
                                  {kycUi.lastRejectReason} {customer.kyc.rejectionReason}
                                </p>
                              )}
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

                      {/* Password (Always Masked — Never Displayed in Plaintext; Admin Can Set New Password) */}
                      <td className="px-4 py-3.5 min-w-[210px]">
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-tabular text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 min-w-[84px] text-center">
                              ••••••••
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(isResetting ? null : customer.customerId);
                                setNewPassDraft('');
                              }}
                              title={t.resetPasswordTitle}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg whitespace-nowrap cursor-pointer"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>ตั้งรหัสผ่านใหม่</span>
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
                                type="password"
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
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 rounded-lg cursor-pointer"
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

                      {/* Orders Count & Quick Inspect & Edit Customer Profile */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <p className="font-mono-tabular font-bold text-slate-900">
                          {stats.count} {t.ordersUnit}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-sky-800 mt-0.5">
                          {formatPrice(stats.totalSpent)}
                        </p>
                        <div className="mt-1.5 flex flex-wrap justify-end gap-1.5">
                          {onAdminUpdateCustomer && (
                            <button
                              type="button"
                              onClick={() => openEditCustomerModal(customer)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>แก้ไขข้อมูลลูกค้า</span>
                            </button>
                          )}
                          {stats.count > 0 && (
                            <button
                              type="button"
                              onClick={() => onInspectCustomerOrders(customer.customerId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>{t.viewOrderHistoryBtn}</span>
                            </button>
                          )}
                        </div>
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

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {kycDraft.status === 'pending' && onRejectCustomerKyc && (
                <button
                  type="button"
                  onClick={() => {
                    const target = kycModalCustomer;
                    setKycModalCustomer(null);
                    setKycDraft(null);
                    setRejectTargetCustomer(target);
                    setRejectReasonDraft('');
                    setRejectReasonError('');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{kycUi.rejectBtn}</span>
                </button>
              )}
              {kycDraft.status === 'pending' && onApproveCustomerKyc && (
                <button
                  type="button"
                  onClick={() => {
                    onApproveCustomerKyc(kycModalCustomer.customerId);
                    setKycModalCustomer(null);
                    setKycDraft(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{kycUi.approveBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                {kycUi.cancelBtn}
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
                    createdAt: kycDraft.verifiedAt || new Date().toLocaleString('lo-LA'),
                    lockedByKyc: kycDraft.status === 'verified',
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

      {/* Mandatory Reject KYC Reason Pop-up Modal */}
      {rejectTargetCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setRejectTargetCustomer(null);
            setRejectReasonDraft('');
            setRejectReasonError('');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-2 border-rose-200 max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-rose-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-base sm:text-lg font-bold text-rose-950">
                    {kycUi.rejectModalTitle}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {rejectTargetCustomer.kyc?.fullName || rejectTargetCustomer.fullName} ·{' '}
                    <span className="font-mono-tabular font-semibold">
                      {rejectTargetCustomer.customerId}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRejectTargetCustomer(null);
                  setRejectReasonDraft('');
                  setRejectReasonError('');
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {kycUi.rejectModalSubtitle}
            </p>

            {/* Quick-fill Reason Chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-700">
                {kycUi.quickReasonsLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {kycUi.quickReasons.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setRejectReasonDraft(chip);
                      setRejectReasonError('');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors text-left cursor-pointer ${
                      rejectReasonDraft === chip
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Required Comment Textarea */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800">
                {kycUi.commentLabel}
              </label>
              <textarea
                rows={3}
                value={rejectReasonDraft}
                onChange={(e) => {
                  setRejectReasonDraft(e.target.value);
                  if (rejectReasonError) setRejectReasonError('');
                }}
                placeholder={kycUi.commentPlaceholder}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FFF9FA] border border-rose-200 rounded-xl focus:outline-none focus:bg-white focus:border-rose-500 resize-none"
              />
              {rejectReasonError && (
                <p className="text-xs font-semibold text-rose-700">
                  {rejectReasonError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTargetCustomer(null);
                  setRejectReasonDraft('');
                  setRejectReasonError('');
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {kycUi.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectKyc}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>{kycUi.confirmRejectBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Register New Customer Modal */}
      {showCreateCustomerModal && onAdminCreateCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateCustomerModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-sky-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    ลงทะเบียนลูกค้าใหม่ (Admin)
                  </h4>
                  <p className="text-xs text-slate-500">
                    สร้างบัญชีลูกค้าใหม่พร้อมรูปโปรไฟล์ ที่อยู่จัดส่ง และบัญชีธนาคารเริ่มต้น
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCustomerModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreateCustomer} className="space-y-4 text-xs">
              {/* Profile Photo Upload */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#F8FCFF] border border-sky-100">
                <div className="w-16 h-16 rounded-2xl border border-sky-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {createAvatarUrl ? (
                    <img
                      src={createAvatarUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-sky-400" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-800">รูปโปรไฟล์ลูกค้า (ไม่บังคับ)</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={createAvatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFileToDataUrl(file, 480, 0.85);
                          setCreateAvatarUrl(dataUrl);
                        } catch {
                          setCreateCustomerError('ไม่สามารถอัปโหลดรูปภาพได้');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => createAvatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-sky-300 text-sky-800 font-bold hover:bg-sky-50 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>อัปโหลดรูป</span>
                    </button>
                    {createAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setCreateAvatarUrl('')}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                      >
                        ลบรูป
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Basic Account Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ชื่อ-นามสกุลลูกค้า *</label>
                  <input
                    type="text"
                    required
                    value={createFullName}
                    onChange={(e) => setCreateFullName(e.target.value)}
                    placeholder="เช่น สมชาย ใจดี"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เบอร์โทรศัพท์ *</label>
                  <input
                    type="tel"
                    required
                    value={createPhone}
                    onChange={(e) => setCreatePhone(e.target.value)}
                    placeholder="เช่น 020XXXXXXXX"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">รหัสผ่านเริ่มต้น (อย่างน้อย 4 ตัวอักษร) *</label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="ตั้งรหัสผ่านสำหรับให้ลูกค้าใช้เข้าสู่ระบบ"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Initial Shipping Address */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" />
                  <span>ที่อยู่จัดส่งเริ่มต้น (ไม่บังคับ)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={createProvince}
                    onChange={(e) => setCreateProvince(e.target.value)}
                    placeholder="แขวง / จังหวัด"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createDistrict}
                    onChange={(e) => setCreateDistrict(e.target.value)}
                    placeholder="เมือง / อำเภอ"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createVillage}
                    onChange={(e) => setCreateVillage(e.target.value)}
                    placeholder="บ้าน / ตำบล"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createShippingBranch}
                    onChange={(e) => setCreateShippingBranch(e.target.value)}
                    placeholder="สาขาขนส่ง (เช่น อนุสิด / มีชัย)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Initial Bank Account */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>บัญชีธนาคารที่ผูก (ไม่บังคับ)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={createBankId}
                    onChange={(e) => setCreateBankId(e.target.value as CustomerBankId)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  >
                    {CUSTOMER_BANK_OPTIONS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.shortName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={createBankAccName}
                    onChange={(e) => setCreateBankAccName(e.target.value)}
                    placeholder="ชื่อบัญชี"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createBankAccNumber}
                    onChange={(e) =>
                      setCreateBankAccNumber(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="เลขบัญชี (ตัวเลข)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              {createCustomerError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {createCustomerError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCustomerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  {kycUi.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={createCustomerBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{createCustomerBusy ? 'กำลังบันทึก...' : 'ลงทะเบียนลูกค้า'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Full Customer Profile Modal */}
      {editingCustomer && onAdminUpdateCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingCustomer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-indigo-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-indigo-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    แก้ไขข้อมูลลูกค้า · {editingCustomer.customerId}
                  </h4>
                  <p className="text-xs text-slate-500">
                    แก้ไขรูปโปรไฟล์ ชื่อ เบอร์โทร รหัสผ่านใหม่ ที่อยู่จัดส่ง และบัญชีธนาคารที่ผูกไว้
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEditCustomer} className="space-y-4 text-xs">
              {/* Avatar Upload / Remove */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                <div className="w-16 h-16 rounded-2xl border border-indigo-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {editAvatarUrl ? (
                    <img
                      src={editAvatarUrl}
                      alt={editFullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-indigo-400" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-800">รูปโปรไฟล์ลูกค้า</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={editAvatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFileToDataUrl(file, 480, 0.85);
                          setEditAvatarUrl(dataUrl);
                        } catch {
                          setEditCustomerError('ไม่สามารถอัปโหลดรูปภาพได้');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => editAvatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-800 font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>เปลี่ยนรูปโปรไฟล์</span>
                    </button>
                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                      >
                        ลบรูป
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Name, Phone, Optional New Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ชื่อ-นามสกุล *</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">เบอร์โทรศัพท์ *</label>
                  <input
                    type="tel"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">
                    ตั้งรหัสผ่านใหม่ (เว้นว่างหากไม่ต้องการเปลี่ยนรหัสผ่าน)
                  </label>
                  <input
                    type="password"
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่านใหม่อย่างน้อย 4 ตัวอักษร..."
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Shipping Addresses (Up to 3) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-600" />
                    <span>ที่อยู่จัดส่ง ({editAddresses.length}/3)</span>
                  </p>
                  {editAddresses.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditAddresses((prev) => [
                          ...prev,
                          {
                            id: `addr-${Date.now()}`,
                            label: `ที่อยู่ ${prev.length + 1}`,
                            province: '',
                            district: '',
                            village: '',
                            shippingBranch: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>เพิ่มที่อยู่</span>
                    </button>
                  )}
                </div>

                {editAddresses.length === 0 ? (
                  <p className="text-slate-400 text-center py-2">ยังไม่มีที่อยู่จัดส่ง</p>
                ) : (
                  <div className="space-y-2.5">
                    {editAddresses.map((addr, idx) => (
                      <div
                        key={addr.id || idx}
                        className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-700">
                            ที่อยู่ #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditAddresses((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>ลบ</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={addr.province || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, province: e.target.value } : item
                                )
                              )
                            }
                            placeholder="แขวง / จังหวัด"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.district || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, district: e.target.value } : item
                                )
                              )
                            }
                            placeholder="เมือง / อำเภอ"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.village || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, village: e.target.value } : item
                                )
                              )
                            }
                            placeholder="บ้าน / ตำบล"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.shippingBranch || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, shippingBranch: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="สาขาขนส่ง"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Bank Account */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-sky-600" />
                    <span>บัญชีธนาคารที่ผูกกับลูกค้า</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditHasBank((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                      editHasBank
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-sky-50 text-sky-800 border-sky-200'
                    }`}
                  >
                    {editHasBank ? 'ลบบัญชีธนาคารที่ผูก' : '+ ผูกบัญชีธนาคาร'}
                  </button>
                </div>

                {editHasBank ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={editBankId}
                      onChange={(e) => setEditBankId(e.target.value as CustomerBankId)}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      {CUSTOMER_BANK_OPTIONS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shortName}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editBankAccName}
                      onChange={(e) => setEditBankAccName(e.target.value)}
                      placeholder="ชื่อบัญชี"
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      value={editBankAccNumber}
                      onChange={(e) =>
                        setEditBankAccNumber(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="เลขบัญชี (ตัวเลข)"
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono-tabular"
                    />
                  </div>
                ) : (
                  <p className="text-slate-400">ไม่ได้ผูกบัญชีธนาคาร</p>
                )}
              </div>

              {editCustomerError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {editCustomerError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  {kycUi.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={editCustomerBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editCustomerBusy ? 'กำลังบันทึก...' : 'บันทึกข้อมูลลูกค้า'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Zoomable Photo Lightbox */}
      <ImageLightboxModal
        isOpen={Boolean(zoomPhotoUrl)}
        images={zoomPhotoUrl ? [{ url: zoomPhotoUrl, caption: 'KYC Preview' }] : []}
        onClose={() => setZoomPhotoUrl(null)}
      />
    </div>
  );
};
