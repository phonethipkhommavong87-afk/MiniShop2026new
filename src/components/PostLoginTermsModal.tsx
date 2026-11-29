import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Headphones,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';

export interface StorePolicyClause {
  number: string;
  heading: string;
  paragraphs: string[];
  tone: 'warning' | 'kyc' | 'policy' | 'accept';
}

export interface StorePolicyLocaleContent {
  badge: string;
  title: string;
  intro: string;
  clauses: StorePolicyClause[];
  supportHeading: string;
  supportBody: string;
  supportHours: string;
  checkAcceptLabel: string;
  mustCheckHint: string;
  continueBtn: string;
  backBtn: string;
}

export const STORE_POLICY_CONTENT: Record<AppLanguage, StorePolicyLocaleContent> = {
  lo: {
    badge: 'ຂໍ້ຕົກລົງ ແລະ ນະໂຍບາຍການໃຫ້ບໍລິການ',
    title: 'ຂໍ້ຕົກລົງ ແລະ ເງື່ອນໄຂການໃຫ້ບໍລິການ (Terms of Service)',
    intro:
      'ຍິນດີຕ້ອນຮັບສູ່ການໃຊ້ບໍລິການເວັບໄຊ/ແອັບພລິເຄຊັນຂອງພວກເຮົາ. ການທີ່ທ່ານເຂົ້າເຖິງ ຫຼື ໃຊ້ບໍລິການລະບົບຂອງພວກເຮົາ ຖືວ່າທ່ານໄດ້ອ່ານ, ເຂົ້າໃຈ ແລະ ຕົກລົງຍິນຍອມຜູກພັນຕາມເງື່ອນໄຂການໃຫ້ບໍລິການທັງໝົດດັ່ງຕໍ່ໄປນີ້:',
    clauses: [
      {
        number: 'ຂໍ້ທີ 1',
        heading: 'ນະໂຍບາຍການຊຳລະເງິນ ແລະ ການຍົກເລີກຄຳສັ່ງຊື້ (Payment & Cancellation Policy)',
        tone: 'warning',
        paragraphs: [
          'ເມື່ອຜູ້ໃຊ້ງານໄດ້ດຳເນີນການຊຳລະເງິນສຳເລັດສົມບູນແລ້ວ ທາງເວັບໄຊ/ແອັບພລິເຄຊັນຂໍສະຫງວນສິດບໍ່ສາມາດຄືນເງິນໄດ້ໃນທຸກກໍລະນີ (Non-Refundable).',
          'ຜູ້ໃຊ້ງານສາມາດກົດຍົກເລີກຄຳສັ່ງຊື້ໄດ້ຕາມຂັ້ນຕອນ ແລະ ເງື່ອນໄຂທີ່ລະບົບກຳນົດເທົ່ານັ້ນ ໂດຍການຍົກເລີກຄຳສັ່ງຊື້ດັ່ງກ່າວຈະບໍ່ມີຜົນໃຫ້ເກີດສິດໃນການຂໍຄືນເງິນສົດຍ້ອນຫຼັງ. ກະລຸນາກວດສອບລາຍລະອຽດສິນຄ້າ, ຈຳນວນ ແລະ ຂໍ້ມູນໃຫ້ຖືກຕ້ອງຄົບຖ້ວນກ່ອນຢືນຢັນການຊຳລະເງິນທຸກຄັ້ງ.',
        ],
      },
      {
        number: 'ຂໍ້ທີ 2',
        heading: 'ການເກັບກຳຂໍ້ມູນສ່ວນບຸກຄົນ ແລະ ການຢືນຢັນຕົວຕົນ (Personal Data & KYC)',
        tone: 'kyc',
        paragraphs: [
          'ເພື່ອຄວາມປອດໄພໃນການເຮັດທຸລະກຳ ແລະ ປ້ອງກັນການທຸຈະລິດ ທາງລະບົບຂໍສະຫງວນສິດໃນການຂໍຂໍ້ມູນສ່ວນບຸກຄົນ, ເອກະສານ ຫຼື ຫຼັກຖານທີ່ກ່ຽວຂ້ອງ ເພື່ອໃຊ້ໃນຂັ້ນຕອນການຢືນຢັນຕົວຕົນ (KYC).',
          'ຜູ້ໃຊ້ງານຕົກລົງທີ່ຈະໃຫ້ຂໍ້ມູນທີ່ເປັນຄວາມຈິງ, ຖືກຕ້ອງ ແລະ ເປັນປັດຈຸບັນ. ຫາກຜູ້ໃຊ້ງານປະຕິເສດການໃຫ້ຂໍ້ມູນ ຫຼື ບໍ່ຜ່ານການຢືນຢັນຕົວຕົນ ທາງລະບົບຂໍສະຫງວນສິດໃນການລະງັບ ຫຼື ຈຳກັດການໃຊ້ງານບາງສ່ວນ ຫຼື ທັງໝົດ.',
        ],
      },
      {
        number: 'ຂໍ້ທີ 3',
        heading: 'ຂອບເຂດການໃຫ້ບໍລິການ ແລະ ການພິຈາລະນາສິດ (Scope of Service & Discretion)',
        tone: 'policy',
        paragraphs: [
          'ການໃຫ້ບໍລິການ, ໂປຣໂມຊັນ, ສ່ວນຫຼຸດ ຫຼື ສິດທິພິເສດຕ່າງໆ ຈະເປັນໄປຕາມກົດເກນທີ່ທາງເວັບໄຊ/ແອັບພລິເຄຊັນກຳນົດເທົ່ານັ້ນ ໂດຍຜູ້ໃຊ້ງານບໍ່ສາມາດຮຽກຮ້ອງ ຫຼື ໂຕ້ແຍ້ງສິດນອກເໜືອຈາກກົດເກນທີ່ກຳນົດໄວ້ໄດ້.',
          'ທາງເວັບໄຊ/ແອັບພລິເຄຊັນຂໍສະຫງວນສິດໃນການປ່ຽນແປງ, ປັບປຸງ ຫຼື ຍົກເລີກເງື່ອນໄຂການໃຫ້ບໍລິການໂດຍບໍ່ຈຳເປັນຕ້ອງແຈ້ງໃຫ້ຊາບລ່ວງໜ້າ.',
        ],
      },
      {
        number: 'ຂໍ້ທີ 4',
        heading: 'ການຍອມຮັບເງື່ອນໄຂ (Acceptance of Terms)',
        tone: 'accept',
        paragraphs: [
          'ການກົດຍອມຮັບ ແລະ ເຂົ້າໃຊ້ງານລະບົບນີ້ ຖືເປັນການສະແດງເຈດຕະນາຢ່າງຊັດເຈນວ່າຜູ້ໃຊ້ງານໄດ້ອ່ານ, ເຂົ້າໃຈ ແລະ ຕົກລົງປະຕິບັດຕາມເງື່ອນໄຂທັງໝົດຂ້າງເທິງໂດຍບໍ່ມີຂໍ້ໂຕ້ແຍ້ງໃດໆ.',
        ],
      },
    ],
    supportHeading: 'ຊ່ອງທາງຕິດຕໍ່ຝ່າຍບໍລິການລູກຄ້າ',
    supportBody:
      'ຫາກທ່ານມີຄຳຖາມກ່ຽວກັບເງື່ອນໄຂການໃຫ້ບໍລິການ ການສັ່ງຊື້ ຫຼື ການຢືນຢັນຕົວຕົນ ສາມາດຕິດຕໍ່ຝ່າຍບໍລິການລູກຄ້າໄດ້ທຸກວັນ.',
    supportHours: 'ເວລາທຳການ: 08:00 ໂມງເຊົ້າ – 20:00 ໂມງແລງ',
    checkAcceptLabel: 'ຂ້ອຍຍອມຮັບເງື່ອນໄຂການໃຫ້ບໍລິການຕາມທີ່ເວັບໄຊ/ແອັບພລິເຄຊັນກຳນົດ',
    mustCheckHint: 'ກະລຸນາອ່ານ ແລະ ຕິກຖືກໃນຊ່ອງຢືນຢັນດ້ານເທິງ ເພື່ອກົດຍອມຮັບ ແລະ ດຳເນີນການຕໍ່',
    continueBtn: 'ຍອມຮັບ ແລະ ດຳເນີນການຕໍ່',
    backBtn: 'ຍ້ອນກັບ',
  },
  th: {
    badge: 'ข้อตกลงและนโยบายการให้บริการ',
    title: 'ข้อตกลงและเงื่อนไขการให้บริการ (Terms of Service)',
    intro:
      'ยินดีต้อนรับสู่การใช้บริการเว็บไซต์/แอปพลิเคชันของเรา การที่ท่านเข้าถึงหรือใช้บริการระบบของเรา ถือว่าท่านได้อ่าน เข้าใจ และตกลงยินยอมผูกพันตามเงื่อนไขการให้บริการทั้งหมดดังต่อไปนี้:',
    clauses: [
      {
        number: 'ข้อที่ 1',
        heading: 'นโยบายการชำระเงินและการยกเลิกคำสั่งซื้อ (Payment & Cancellation Policy)',
        tone: 'warning',
        paragraphs: [
          'เมื่อผู้ใช้งานได้ดำเนินการชำระเงินเสร็จสมบูรณ์แล้ว ทางเว็บไซต์/แอปพลิเคชันขอสงวนสิทธิ์ไม่สามารถคืนเงินได้ในทุกกรณี (Non-Refundable)',
          'ผู้ใช้งานสามารถกดยกเลิกคำสั่งซื้อได้ตามขั้นตอนและเงื่อนไขที่ระบบกำหนดเท่านั้น โดยการยกเลิกคำสั่งซื้อดังกล่าวจะไม่มีผลให้เกิดสิทธิ์ในการขอคืนเงินสดย้อนหลัง กรุณาตรวจสอบรายละเอียดสินค้า จำนวน และข้อมูลให้ถูกต้องครบถ้วนก่อนยืนยันการชำระเงินทุกครั้ง',
        ],
      },
      {
        number: 'ข้อที่ 2',
        heading: 'การเก็บรวบรวมข้อมูลส่วนบุคคลและการยืนยันตัวตน (Personal Data & KYC)',
        tone: 'kyc',
        paragraphs: [
          'เพื่อความปลอดภัยในการทำธุรกรรมและป้องกันการทุจริต ทางระบบขอสงวนสิทธิ์ในการขอข้อมูลส่วนบุคคล เอกสาร หรือหลักฐานที่เกี่ยวข้อง เพื่อใช้ในขั้นตอนการยืนยันตัวตน (KYC)',
          'ผู้ใช้งานตกลงที่จะให้ข้อมูลที่เป็นความจริง ถูกต้อง และเป็นปัจจุบัน หากผู้ใช้งานปฏิเสธการให้ข้อมูลหรือไม่ผ่านการยืนยันตัวตน ทางระบบขอสงวนสิทธิ์ในการระงับหรือจำกัดการใช้งานบางส่วนหรือทั้งหมด',
        ],
      },
      {
        number: 'ข้อที่ 3',
        heading: 'ขอบเขตการให้บริการและการพิจารณาสิทธิ์ (Scope of Service & Discretion)',
        tone: 'policy',
        paragraphs: [
          'การให้บริการ โปรโมชั่น ส่วนลด หรือสิทธิพิเศษต่างๆ จะเป็นไปตามกฎเกณฑ์ที่ทางเว็บไซต์/แอปพลิเคชันกำหนดเท่านั้น โดยผู้ใช้งานไม่สามารถเรียกร้องหรือโต้แย้งสิทธิ์นอกเหนือจากกฎเกณฑ์ที่กำหนดไว้ได้',
          'ทางเว็บไซต์/แอปพลิเคชันขอสงวนสิทธิ์ในการเปลี่ยนแปลง ปรับปรุง หรือยกเลิกเงื่อนไขการให้บริการโดยไม่จำเป็นต้องแจ้งให้ทราบล่วงหน้า',
        ],
      },
      {
        number: 'ข้อที่ 4',
        heading: 'การยอมรับเงื่อนไข (Acceptance of Terms)',
        tone: 'accept',
        paragraphs: [
          'การกดยอมรับและเข้าใช้งานระบบนี้ ถือเป็นการแสดงเจตนาอย่างชัดเจนว่าผู้ใช้งานได้อ่าน เข้าใจ และตกลงปฏิบัติตามเงื่อนไขทั้งหมดข้างต้นโดยไม่มีข้อโต้แย้งใดๆ',
        ],
      },
    ],
    supportHeading: 'ช่องทางติดต่อฝ่ายบริการลูกค้า',
    supportBody:
      'หากมีข้อสงสัยเกี่ยวกับเงื่อนไขการให้บริการ การสั่งซื้อ หรือการยืนยันตัวตน สามารถติดต่อฝ่ายบริการลูกค้าได้ทุกวัน',
    supportHours: 'เวลาทำการ: 08:00 น. – 20:00 น. (8 โมงเช้า ถึง 8 โมงเย็น)',
    checkAcceptLabel: 'ฉันยอมรับเงื่อนไขการให้บริการตามที่เว็บไซต์/แอปพลิเคชันกำหนด',
    mustCheckHint: 'กรุณาอ่านและติ๊กถูกในช่องด้านบนเพื่อเปิดใช้งานปุ่มยอมรับและดำเนินการต่อ',
    continueBtn: 'ยอมรับและดำเนินการต่อ',
    backBtn: 'ย้อนกลับ',
  },
  en: {
    badge: 'Service Agreement & Policy',
    title: 'Terms of Service',
    intro:
      'Welcome to our website and application. By accessing or using our platform, you acknowledge that you have read, understood, and agree to be bound by all of the following Terms of Service:',
    clauses: [
      {
        number: 'Clause 1',
        heading: 'Payment & Cancellation Policy',
        tone: 'warning',
        paragraphs: [
          'Once payment has been successfully completed, our website/application strictly reserves the right to enforce a Non-Refundable policy under all circumstances.',
          'Users may cancel orders only according to the procedures and rules established by the system. Such cancellation does not entitle the user to any retroactive cash refund. Please verify product details, quantities, and all order information carefully before confirming payment.',
        ],
      },
      {
        number: 'Clause 2',
        heading: 'Personal Data Collection & Identity Verification (KYC)',
        tone: 'kyc',
        paragraphs: [
          'For transaction security and fraud prevention, the platform reserves the right to request personal data, documents, or supporting evidence for identity verification (KYC).',
          'Users agree to provide truthful, accurate, and up-to-date information. If a user refuses to provide the requested details or fails identity verification, the platform reserves the right to suspend or restrict access in part or in full.',
        ],
      },
      {
        number: 'Clause 3',
        heading: 'Scope of Service & Discretion',
        tone: 'policy',
        paragraphs: [
          'All services, promotions, discounts, and special benefits are governed strictly by the rules defined by the website/application. Users may not claim or dispute benefits outside the established rules.',
          'The website/application reserves the right to modify, update, or terminate these Terms of Service at any time without prior notice.',
        ],
      },
      {
        number: 'Clause 4',
        heading: 'Acceptance of Terms',
        tone: 'accept',
        paragraphs: [
          'Clicking Accept and using this system constitutes an explicit confirmation that the user has read, understood, and unconditionally agrees to comply with all terms above without dispute.',
        ],
      },
    ],
    supportHeading: 'Customer Support',
    supportBody:
      'If you have any questions regarding these Terms of Service, orders, or identity verification, please contact our customer support team.',
    supportHours: 'Operating Hours: 08:00 AM – 08:00 PM (Daily)',
    checkAcceptLabel: 'I accept the Terms of Service as specified by this website/application',
    mustCheckHint: 'Please tick the checkbox above to enable the Accept & Continue button',
    continueBtn: 'Accept & Continue',
    backBtn: 'Back',
  },
  zh: {
    badge: '服务协议与平台政策',
    title: '服务条款与使用协议 (Terms of Service)',
    intro:
      '欢迎使用本网站/应用程序服务。您访问或使用本平台即表示您已完整阅读、充分理解并同意接受以下全部服务条款的约束：',
    clauses: [
      {
        number: '第一条',
        heading: '支付与订单取消政策 (Payment & Cancellation Policy)',
        tone: 'warning',
        paragraphs: [
          '用户完成付款后，本网站/应用程序保留在任何情况下均不予退款（Non-Refundable）的权利。',
          '用户仅可按照系统规定的流程和条件申请取消订单，且取消订单并不产生事后申请退还现金的权利。请在每次确认支付前仔细核对商品详情、数量及相关信息。',
        ],
      },
      {
        number: '第二条',
        heading: '个人信息收集与身份验证 (Personal Data & KYC)',
        tone: 'kyc',
        paragraphs: [
          '为保障交易安全及防范欺诈行为，本系统保留要求用户提供个人信息、相关证件或证明材料以完成身份验证（KYC）的权利。',
          '用户同意提供真实、准确且最新的信息。如用户拒绝提供信息或未通过身份验证，本系统保留暂停或限制其部分乃至全部使用权限的权利。',
        ],
      },
      {
        number: '第三条',
        heading: '服务范围与裁量权 (Scope of Service & Discretion)',
        tone: 'policy',
        paragraphs: [
          '本平台提供的所有服务、促销活动、折扣及专属权益均严格以网站/应用程序制定的规则为准，用户不得主张或争议超出规定范围之外的权益。',
          '本网站/应用程序保留在不事先通知的情况下修改、更新或终止服务条款的权利。',
        ],
      },
      {
        number: '第四条',
        heading: '条款接受 (Acceptance of Terms)',
        tone: 'accept',
        paragraphs: [
          '点击同意并使用本系统即视为用户明确表示已阅读、理解并无条件同意遵守上述全部条款，无任何异议。',
        ],
      },
    ],
    supportHeading: '客户服务支持',
    supportBody: '如您对服务条款、订单或身份验证有任何疑问，欢迎随时联系我们的客服团队。',
    supportHours: '服务时间：每天 08:00 – 20:00（早8点至晚8点）',
    checkAcceptLabel: '我接受本网站/应用程序规定的服务条款',
    mustCheckHint: '请先勾选上方确认框后再点击“同意并继续”',
    continueBtn: '同意并继续',
    backBtn: '返回',
  },
};

export const getClauseVisualStyle = (tone: StorePolicyClause['tone']) => {
  switch (tone) {
    case 'warning':
      return {
        card: 'bg-rose-50/55 border-rose-200/90',
        badge: 'bg-rose-100 text-rose-800 border border-rose-200',
        bullet: 'bg-rose-500',
        text: 'text-rose-950/90',
        icon: AlertTriangle,
        iconColor: 'text-rose-600',
      };
    case 'kyc':
      return {
        card: 'bg-sky-50/60 border-sky-200/90',
        badge: 'bg-sky-100 text-sky-800 border border-sky-200',
        bullet: 'bg-sky-500',
        text: 'text-slate-700',
        icon: UserCheck,
        iconColor: 'text-sky-600',
      };
    case 'accept':
      return {
        card: 'bg-emerald-50/55 border-emerald-200/90',
        badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
        bullet: 'bg-emerald-500',
        text: 'text-slate-700',
        icon: CheckCircle2,
        iconColor: 'text-emerald-600',
      };
    case 'policy':
    default:
      return {
        card: 'bg-white border-sky-100',
        badge: 'bg-sky-100 text-sky-800 border border-sky-200/80',
        bullet: 'bg-blue-500',
        text: 'text-slate-700',
        icon: Scale,
        iconColor: 'text-blue-600',
      };
  }
};

interface PostLoginTermsModalProps {
  open: boolean;
  sessionKey: number;
  language: AppLanguage;
  onAcceptAll: () => void;
}

export const PostLoginTermsModal: React.FC<PostLoginTermsModalProps> = ({
  open,
  sessionKey,
  language,
  onAcceptAll,
}) => {
  const [hasAccepted, setHasAccepted] = useState(false);

  useEffect(() => {
    if (open) {
      setHasAccepted(false);
    }
  }, [open, sessionKey]);

  if (!open) return null;

  const content = STORE_POLICY_CONTENT[language];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5 touch-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-login-terms-title"
    >
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-sky-200 max-h-[92vh] flex flex-col overflow-hidden touch-auto">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#0C4A6E] text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-sky-100">
                {content.badge}
              </p>
              <h2
                id="post-login-terms-title"
                className="font-display text-base sm:text-lg font-bold leading-snug"
              >
                {content.title}
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Terms Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5 bg-[#F8FCFF]">
          <div className="p-3.5 rounded-2xl bg-white border border-sky-200/80 shadow-2xs">
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {content.intro}
            </p>
          </div>

          {content.clauses.map((clause) => {
            const style = getClauseVisualStyle(clause.tone);
            const ClauseIcon = style.icon;
            return (
              <div
                key={clause.number}
                className={`p-4 rounded-2xl border shadow-2xs space-y-2.5 ${style.card}`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 mt-0.5 ${style.badge}`}
                  >
                    <ClauseIcon className={`w-3.5 h-3.5 ${style.iconColor}`} />
                    <span>{clause.number}</span>
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {clause.heading}
                  </h3>
                </div>
                <div className="space-y-2 pl-0.5">
                  {clause.paragraphs.map((paragraph, pIdx) => (
                    <div key={pIdx} className="flex items-start gap-2">
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${style.bullet}`}
                      />
                      <p
                        className={`text-xs sm:text-[13px] leading-relaxed ${
                          clause.tone === 'warning' && pIdx === 0
                            ? 'text-rose-800 font-semibold'
                            : style.text
                        }`}
                      >
                        {paragraph}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Customer Support Hours Box */}
          <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-bold text-sky-950">
                {content.supportHeading}
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                {content.supportBody}
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 bg-white border border-sky-200 px-2.5 py-1 rounded-lg mt-1">
                <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>{content.supportHours}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Mandatory Single Checkbox + Accept Action Footer */}
        <div className="px-4 sm:px-5 py-4 bg-white border-t border-sky-100 space-y-3 shrink-0">
          <label
            className={`w-full flex items-start gap-3 p-3 rounded-xl border cursor-pointer select-none transition-colors ${
              hasAccepted
                ? 'bg-sky-50/90 border-sky-500 shadow-2xs'
                : 'bg-slate-50 border-slate-200 hover:border-sky-300'
            }`}
          >
            <input
              type="checkbox"
              checked={hasAccepted}
              onChange={(e) => setHasAccepted(e.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                hasAccepted
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white border-slate-300 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
              {content.checkAcceptLabel}
            </span>
          </label>

          {!hasAccepted && (
            <p className="text-[11px] font-medium text-amber-700 text-center">
              {content.mustCheckHint}
            </p>
          )}

          <button
            type="button"
            disabled={!hasAccepted}
            onClick={onAcceptAll}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-xl shadow-xs transition-all"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{content.continueBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
