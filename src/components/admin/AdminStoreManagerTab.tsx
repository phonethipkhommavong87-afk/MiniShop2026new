import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Edit3,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Palette,
  Plus,
  Ruler,
  Save,
  Search,
  Store,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  Product,
  ProductCategory,
  ProductOptionGroup,
  ProductSize,
  ProductVariant,
  StoreProfile,
} from '../../types/shop';
import {
  CATEGORIES,
  getDefaultSizesForCategory,
  getDefaultVariants,
} from '../../data/products';
import {
  STANDARD_PRODUCT_COLORS,
  standardColorToVariant,
} from '../../data/standardColors';
import { getStoreIdForProduct } from '../../data/storeReviews';
import { ADMIN_I18N, AdminTranslations } from '../../i18n/adminTranslations';
import {
  getLocalizedCategoryLabel,
  getLocalizedProductName,
} from '../../i18n/translations';
import {
  compressImageFileToDataUrl,
  sanitizeImageUrl,
} from '../../utils/safeImage';
import { useCurrency } from '../../context/CurrencyContext';
import { StoreLogoAvatar } from '../StoreLogoAvatar';

interface AdminStoreManagerTabProps {
  language: AppLanguage;
  stores: StoreProfile[];
  products: Product[];
  onSaveStore: (store: StoreProfile) => void;
  onDeleteStore?: (storeId: string) => void;
  onSaveProductEdit: (product: Product) => void;
  onAddProductToStore: (product: Product) => void;
  onDeleteProduct?: (productId: string) => void;
  isShopOwnerView?: boolean;
  scopedStoreId?: string;
}

function generateUniqueProductSku(existingProducts: Product[]): string {
  const existingSet = new Set(
    existingProducts.map((p) => (p.sku || '').trim().toUpperCase())
  );
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 200; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const candidate = `SKU-${code}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `SKU-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

function getPromoStatusLabel(
  startDate: string,
  endDate: string,
  t: AdminTranslations
): {
  text: string;
  cls: string;
} | null {
  if (!startDate && !endDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (startDate && today < startDate) {
    return { text: t.promoWaiting, cls: 'text-amber-700' };
  }
  if (endDate && today > endDate) {
    return { text: t.promoExpired, cls: 'text-rose-700' };
  }
  return { text: t.promoActive, cls: 'text-emerald-700' };
}

interface ColorAndCustomOptionsEditorProps {
  variants: ProductVariant[];
  onChangeVariants: (next: ProductVariant[]) => void;
  customGroups: ProductOptionGroup[];
  onChangeCustomGroups: (next: ProductOptionGroup[]) => void;
}

const ColorAndCustomOptionsEditor: React.FC<ColorAndCustomOptionsEditorProps> = ({
  variants,
  onChangeVariants,
  customGroups,
  onChangeCustomGroups,
}) => {
  const [newGroupName, setNewGroupName] = useState('');
  const [choiceDrafts, setChoiceDrafts] = useState<
    Record<string, { label: string; priceDelta: string }>
  >({});

  const toggleStandardColor = (preset: (typeof STANDARD_PRODUCT_COLORS)[number]) => {
    const exists = variants.some(
      (v) =>
        v.id === preset.id ||
        v.colorHex.toLowerCase() === preset.colorHex.toLowerCase() ||
        v.label === preset.labelLo
    );
    if (exists) {
      if (variants.length <= 1) return; // Keep at least 1 color
      onChangeVariants(
        variants.filter(
          (v) =>
            v.id !== preset.id &&
            v.colorHex.toLowerCase() !== preset.colorHex.toLowerCase() &&
            v.label !== preset.labelLo
        )
      );
    } else {
      onChangeVariants([...variants, standardColorToVariant(preset)]);
    }
  };

  const handleAddGroup = () => {
    const clean = newGroupName.trim();
    if (!clean) return;
    const group: ProductOptionGroup = {
      id: `optgrp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      options: [],
    };
    onChangeCustomGroups([...customGroups, group]);
    setNewGroupName('');
  };

  const handleAddChoice = (groupId: string) => {
    const draft = choiceDrafts[groupId];
    const cleanLabel = (draft?.label || '').trim();
    if (!cleanLabel) return;
    const delta = Math.max(0, Number(draft?.priceDelta || 0) || 0);
    onChangeCustomGroups(
      customGroups.map((grp) =>
        grp.id === groupId
          ? {
              ...grp,
              options: [
                ...grp.options,
                {
                  id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  label: cleanLabel,
                  priceDelta: delta > 0 ? delta : undefined,
                },
              ],
            }
          : grp
      )
    );
    setChoiceDrafts((prev) => ({
      ...prev,
      [groupId]: { label: '', priceDelta: '0' },
    }));
  };

  return (
    <div className="space-y-4 pt-2 border-t border-sky-100">
      {/* 12 Standard International Product Colors */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-sky-600" />
            <span>ສີສິນຄ້າ (12 ສີມາດຕະຖານສາກົນ · ເລືອກແລ້ວ {variants.length} ສີ)</span>
          </p>
          <span className="text-[10px] text-slate-500">
            ຄລິກເພື່ອເລືອກ ຫຼື ຍົກເລີກ (ຕ້ອງມີຢ່າງໜ້ອຍ 1 ສີ)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {STANDARD_PRODUCT_COLORS.map((preset) => {
            const isSelected = variants.some(
              (v) =>
                v.id === preset.id ||
                v.colorHex.toLowerCase() === preset.colorHex.toLowerCase() ||
                v.label === preset.labelLo
            );
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => toggleStandardColor(preset)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-500 text-sky-950 ring-1 ring-sky-400'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-sky-300'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: preset.colorHex }}
                >
                  {isSelected && (
                    <Check
                      className={`w-2.5 h-2.5 ${
                        preset.id === 'std-white' ||
                        preset.id === 'std-yellow' ||
                        preset.id === 'std-silver'
                          ? 'text-slate-900'
                          : 'text-white'
                      }`}
                    />
                  )}
                </span>
                <span className="truncate">{preset.labelLo}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unlimited Custom Option Groups */}
      <div className="space-y-2.5 pt-2 border-t border-sky-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              ກຸ່ມຕົວເລືອກສິນຄ້າແບບກຳນົດເອງ ({customGroups.length} ກຸ່ມ)
            </span>
          </p>
          <span className="text-[10px] text-slate-500">
            ເຊັ່ນ: ຄວາມຈຸ, ລຸ້ນ, ວັດສະດຸ, ແພັກເກັດ (ເພີ່ມໄດ້ບໍ່ຈຳກັດ)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddGroup();
              }
            }}
            placeholder="ຊື່ກຸ່ມຕົວເລືອກໃໝ່ (ເຊັ່ນ: ຄວາມຈຸ, ລຸ້ນ, ປະເພດປັກສຽບ)"
            className="flex-1 px-3 py-1.5 text-xs bg-white border border-indigo-200 rounded-lg focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={handleAddGroup}
            className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 text-xs font-bold text-indigo-900 bg-indigo-100 hover:bg-indigo-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>ເພີ່ມກຸ່ມຕົວເລືອກ</span>
          </button>
        </div>

        {customGroups.length > 0 && (
          <div className="space-y-2.5">
            {customGroups.map((group) => {
              const draft = choiceDrafts[group.id] || {
                label: '',
                priceDelta: '0',
              };
              return (
                <div
                  key={group.id}
                  className="p-3 rounded-xl bg-white border border-indigo-200/80 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={group.name}
                      onChange={(e) =>
                        onChangeCustomGroups(
                          customGroups.map((g) =>
                            g.id === group.id ? { ...g, name: e.target.value } : g
                          )
                        )
                      }
                      className="flex-1 px-2.5 py-1 text-xs font-bold text-indigo-950 bg-indigo-50/50 border border-indigo-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeCustomGroups(
                          customGroups.filter((g) => g.id !== group.id)
                        )
                      }
                      title="ລຶບກຸ່ມຕົວເລືອກ"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>ລຶບກຸ່ມ</span>
                    </button>
                  </div>

                  {/* Existing Choices */}
                  <div className="flex flex-wrap gap-1.5">
                    {group.options.length === 0 ? (
                      <span className="text-[11px] text-slate-400">
                        ຍັງບໍ່ມີຕົວເລືອກຍ່ອຍໃນກຸ່ມນີ້ — ເພີ່ມດ້ານລຸ່ມ
                      </span>
                    ) : (
                      group.options.map((opt) => (
                        <span
                          key={opt.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-950"
                        >
                          <span>{opt.label}</span>
                          {opt.priceDelta && opt.priceDelta > 0 && (
                            <span className="font-mono-tabular text-[11px] text-sky-700">
                              +₭{opt.priceDelta.toLocaleString('en-US')}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onChangeCustomGroups(
                                customGroups.map((g) =>
                                  g.id === group.id
                                    ? {
                                        ...g,
                                        options: g.options.filter(
                                          (o) => o.id !== opt.id
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            aria-label="ລຶບຕົວເລືອກ"
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  {/* Add New Choice Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={draft.label}
                      onChange={(e) =>
                        setChoiceDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, label: e.target.value },
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddChoice(group.id);
                        }
                      }}
                      placeholder="ຊື່ຕົວເລືອກຍ່ອຍ (ເຊັ່ນ: 128GB, 256GB)"
                      className="sm:col-span-6 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      min="0"
                      value={draft.priceDelta}
                      onChange={(e) =>
                        setChoiceDrafts((prev) => ({
                          ...prev,
                          [group.id]: { ...draft, priceDelta: e.target.value },
                        }))
                      }
                      placeholder="ລາຄາບວກເພີ່ມ (ກີບ)"
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddChoice(group.id)}
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs font-bold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg cursor-pointer"
                    >
                      + ເພີ່ມຕົວເລືອກ
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const AdminStoreManagerTab: React.FC<AdminStoreManagerTabProps> = ({
  language,
  stores,
  products,
  onSaveStore,
  onDeleteStore,
  onSaveProductEdit,
  onAddProductToStore,
  onDeleteProduct,
  isShopOwnerView = false,
  scopedStoreId,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const visibleStores = useMemo(
    () =>
      isShopOwnerView && scopedStoreId
        ? stores.filter((s) => s.id === scopedStoreId)
        : stores,
    [stores, isShopOwnerView, scopedStoreId]
  );
  const [storeQuery, setStoreQuery] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    (isShopOwnerView && scopedStoreId) || stores[0]?.id || ''
  );
  const [showCreateStoreForm, setShowCreateStoreForm] = useState(false);
  const [newStoreName, setNewStoreName] = useState('');
  const [newStoreCity, setNewStoreCity] = useState('ນະຄອນຫຼວງວຽງຈັນ');
  const [newStoreLogo, setNewStoreLogo] = useState('');
  const [confirmDeleteStoreId, setConfirmDeleteStoreId] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  React.useEffect(() => {
    if (isShopOwnerView && scopedStoreId) {
      setSelectedStoreId(scopedStoreId);
    }
  }, [isShopOwnerView, scopedStoreId]);

  // Editable store form draft
  const selectedStore = useMemo(
    () =>
      visibleStores.find((s) => s.id === selectedStoreId) ||
      visibleStores[0] ||
      null,
    [visibleStores, selectedStoreId]
  );

  const [storeDraftName, setStoreDraftName] = useState('');
  const [isQuickRenamingStore, setIsQuickRenamingStore] = useState(false);
  const [quickRenameValue, setQuickRenameValue] = useState('');
  const [storeDraftLogo, setStoreDraftLogo] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDiscount, setPromoDiscount] = useState('');
  const [promoStartDate, setPromoStartDate] = useState('');
  const [promoEndDate, setPromoEndDate] = useState('');
  const [storeFeedback, setStoreFeedback] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Selected store's products & local editable drafts
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productDraft, setProductDraft] = useState<Product | null>(null);
  const [productSavedId, setProductSavedId] = useState<string | null>(null);

  // Add Size draft for editing product
  const [newSizeLabel, setNewSizeLabel] = useState('');
  const [newSizeDim, setNewSizeDim] = useState('');
  const [newSizePriceDelta, setNewSizePriceDelta] = useState('0');

  // Add New Product to Store form
  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdSku, setNewProdSku] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<string>('');
  const [newProdPrice, setNewProdPrice] = useState('250000');
  const [newProdCostPrice, setNewProdCostPrice] = useState('0');
  const [newProdStock, setNewProdStock] = useState('20');
  const [newProdDiscount, setNewProdDiscount] = useState('0');
  const [newProdPromo, setNewProdPromo] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdImage, setNewProdImage] = useState(
    '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
  );
  const [newProdExtraImages, setNewProdExtraImages] = useState<string[]>([]);
  const [newProdSizes, setNewProdSizes] = useState<ProductSize[]>(() =>
    getDefaultSizesForCategory('home-living')
  );
  const [newProdVariants, setNewProdVariants] = useState<ProductVariant[]>(() =>
    STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant)
  );
  const [newProdCustomGroups, setNewProdCustomGroups] = useState<
    ProductOptionGroup[]
  >([]);
  const [createSizeLabel, setCreateSizeLabel] = useState('');
  const [createSizeDim, setCreateSizeDim] = useState('');
  const [createSizeDelta, setCreateSizeDelta] = useState('0');

  // Sync store editor fields whenever selected store changes
  const selectStoreForEdit = (store: StoreProfile) => {
    setSelectedStoreId(store.id);
    setStoreDraftName(store.name);
    setIsQuickRenamingStore(false);
    setQuickRenameValue(store.name);
    setStoreDraftLogo(store.logoUrl || '');
    setPromoTitle(store.promotion?.title || '');
    setPromoDiscount(
      store.promotion?.discountPercent ? String(store.promotion.discountPercent) : ''
    );
    setPromoStartDate(store.promotion?.startDate || '');
    setPromoEndDate(store.promotion?.endDate || '');
    setEditingProductId(null);
    setProductDraft(null);
    setShowAddProductForm(false);
    setStoreFeedback(null);
    setUploadError(null);
  };

  // Initialize first store once
  React.useEffect(() => {
    if (selectedStore && !storeDraftName && selectedStore.id === selectedStoreId) {
      setStoreDraftName(selectedStore.name);
      setStoreDraftLogo(selectedStore.logoUrl || '');
      setPromoTitle(selectedStore.promotion?.title || '');
      setPromoDiscount(
        selectedStore.promotion?.discountPercent
          ? String(selectedStore.promotion.discountPercent)
          : ''
      );
      setPromoStartDate(selectedStore.promotion?.startDate || '');
      setPromoEndDate(selectedStore.promotion?.endDate || '');
    }
  }, [selectedStore, selectedStoreId, storeDraftName]);

  const productCountByStore = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      const sid = getStoreIdForProduct(p);
      map[sid] = (map[sid] || 0) + 1;
    });
    return map;
  }, [products]);

  const filteredStores = useMemo(() => {
    const q = storeQuery.trim().toLowerCase();
    if (!q) return visibleStores;
    return visibleStores.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.city[language] || '').toLowerCase().includes(q)
    );
  }, [visibleStores, storeQuery, language]);

  const storeProducts = useMemo(() => {
    if (!selectedStore) return [];
    return products.filter((p) => getStoreIdForProduct(p) === selectedStore.id);
  }, [products, selectedStore]);

  const handleUploadStoreLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 360, 0.85);
      setStoreDraftLogo(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.logoUploadError);
    }
  };

  const handleSaveStoreForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore || !storeDraftName.trim()) return;
    setUploadError(null);

    const safeLogo = storeDraftLogo.trim()
      ? sanitizeImageUrl(storeDraftLogo.trim(), '')
      : undefined;
    if (storeDraftLogo.trim() && !safeLogo) {
      setUploadError(t.logoInvalidUrlError);
      return;
    }

    const parsedDiscount = promoDiscount
      ? Math.min(99, Math.max(0, Number(promoDiscount) || 0))
      : undefined;
    const hasPromo = Boolean(
      promoTitle.trim() || promoStartDate || promoEndDate || parsedDiscount
    );

    const updatedStore: StoreProfile = {
      ...selectedStore,
      name: storeDraftName.trim(),
      logoUrl: safeLogo,
      promotion: hasPromo
        ? {
            title: promoTitle.trim() || t.defaultStorePromoTitle,
            discountPercent: parsedDiscount,
            startDate: promoStartDate,
            endDate: promoEndDate,
          }
        : undefined,
    };

    onSaveStore(updatedStore);
    setStoreFeedback(t.storeSavedFeedback(updatedStore.name));
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const handleQuickRenameSave = () => {
    if (!selectedStore) return;
    const cleanName = quickRenameValue.trim();
    if (!cleanName) return;
    const updatedStore: StoreProfile = {
      ...selectedStore,
      name: cleanName,
    };
    onSaveStore(updatedStore);
    setStoreDraftName(cleanName);
    setIsQuickRenamingStore(false);
    setStoreFeedback(`ແກ້ໄຂຊື່ຮ້ານເປັນ "${cleanName}" ສຳເລັດແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const handleCreateNewStore = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newStoreName.trim();
    if (!cleanName) return;
    const cityLabel = newStoreCity.trim() || 'ນະຄອນຫຼວງວຽງຈັນ';
    const createdStore: StoreProfile = {
      id: `store-custom-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      name: cleanName,
      city: {
        lo: cityLabel,
        th: cityLabel,
        en: cityLabel,
        zh: cityLabel,
      },
      logoUrl: newStoreLogo.trim()
        ? sanitizeImageUrl(newStoreLogo.trim(), '') || undefined
        : undefined,
      isCustom: true,
    };
    onSaveStore(createdStore);
    selectStoreForEdit(createdStore);
    setNewStoreName('');
    setNewStoreLogo('');
    setShowCreateStoreForm(false);
    setStoreFeedback(`ສ້າງຮ້ານຄ້າໃໝ່ "${createdStore.name}" ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3500);
  };

  const handleConfirmDeleteStore = (storeId: string) => {
    if (!onDeleteStore) return;
    const target = stores.find((s) => s.id === storeId);
    onDeleteStore(storeId);
    setConfirmDeleteStoreId(null);
    const remaining = stores.filter((s) => s.id !== storeId);
    if (remaining[0]) {
      selectStoreForEdit(remaining[0]);
    }
    setStoreFeedback(`ລຶບຮ້ານຄ້າ "${target?.name || storeId}" ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setStoreFeedback(null), 3500);
  };

  const startEditingProduct = (product: Product) => {
    const sizes = product.sizes?.length
      ? product.sizes.map((s) => ({ ...s }))
      : getDefaultSizesForCategory(product.category);
    setEditingProductId(product.id);
    setProductDraft({
      ...product,
      categoryLabel: getLocalizedCategoryLabel(
        product.category,
        language,
        product.categoryLabel
      ),
      costPrice: product.costPrice ?? 0,
      extraImages: [...(product.extraImages || [])],
      variants:
        product.variants && product.variants.length > 0
          ? product.variants.map((v) => ({ ...v }))
          : STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant),
      customOptionGroups: (product.customOptionGroups || []).map((g) => ({
        ...g,
        options: g.options.map((o) => ({ ...o })),
      })),
      sizes,
    });
    setNewSizeLabel('');
    setNewSizeDim('');
    setNewSizePriceDelta('0');
    setUploadError(null);
  };

  const resolveTypedCategory = (
    rawText: string
  ): { category: Exclude<ProductCategory, 'all'>; categoryLabel: string } => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      return { category: 'ສິນຄ້າທົ່ວໄປ', categoryLabel: 'ສິນຄ້າທົ່ວໄປ' };
    }
    const lower = trimmed.toLowerCase();
    const matchedPreset = CATEGORIES.find(
      (c) =>
        c.id !== 'all' &&
        (c.id.toLowerCase() === lower ||
          c.label.toLowerCase() === lower ||
          getLocalizedCategoryLabel(c.id, language).toLowerCase() === lower)
    );
    if (matchedPreset && matchedPreset.id !== 'all') {
      return {
        category: matchedPreset.id as Exclude<ProductCategory, 'all'>,
        categoryLabel: trimmed,
      };
    }
    return {
      category: trimmed as Exclude<ProductCategory, 'all'>,
      categoryLabel: trimmed,
    };
  };

  const handleUploadProductPrimaryImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'edit' | 'create'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 720, 0.82);
      if (mode === 'edit' && productDraft) {
        setProductDraft({ ...productDraft, image: dataUrl });
      } else {
        setNewProdImage(dataUrl);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.productImageUploadError);
    }
  };

  const handleUploadProductExtraImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    mode: 'edit' | 'create'
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 4)) {
        const dataUrl = await compressImageFileToDataUrl(file, 640, 0.8);
        uploaded.push(dataUrl);
      }
      if (mode === 'edit' && productDraft) {
        setProductDraft({
          ...productDraft,
          extraImages: [...(productDraft.extraImages || []), ...uploaded].slice(0, 6),
        });
      } else {
        setNewProdExtraImages((prev) => [...prev, ...uploaded].slice(0, 6));
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.extraImageUploadError);
    }
  };

  const handleAddSizeToDraft = () => {
    if (!productDraft || !newSizeLabel.trim()) return;
    const nextSize: ProductSize = {
      id: `size-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: newSizeLabel.trim(),
      dimensionText: newSizeDim.trim() || t.defaultSizeDim,
      priceDelta: Math.max(0, Number(newSizePriceDelta) || 0),
      scaleFactor: 1.0,
    };
    setProductDraft({
      ...productDraft,
      sizes: [...(productDraft.sizes || []), nextSize],
    });
    setNewSizeLabel('');
    setNewSizeDim('');
    setNewSizePriceDelta('0');
  };

  const handleSaveProductDraft = () => {
    if (!productDraft || !selectedStore) return;
    const safeMainImg = sanitizeImageUrl(
      productDraft.image,
      '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
    );
    const safeExtras = (productDraft.extraImages || [])
      .map((u) => sanitizeImageUrl(u, ''))
      .filter(Boolean);

    const cleanPrice = Math.max(0, Number(productDraft.price) || 0);
    const cleanCostPrice = Math.max(0, Number(productDraft.costPrice) || 0);
    const cleanDiscount =
      productDraft.discountPercent && productDraft.discountPercent > 0
        ? Math.min(99, Math.max(0, Number(productDraft.discountPercent)))
        : undefined;
    const nextOriginalPrice =
      cleanDiscount && cleanDiscount > 0
        ? Math.max(
            productDraft.originalPrice || 0,
            Math.round(cleanPrice / (1 - cleanDiscount / 100) / 1000) * 1000
          )
        : productDraft.originalPrice;

    const nextTags = new Set(productDraft.collectionTags || []);
    if (cleanDiscount && cleanDiscount > 0) {
      nextTags.add('promotion');
    }

    const cleanedCustomGroups = (productDraft.customOptionGroups || [])
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        options: g.options.filter((o) => o.label.trim()),
      }))
      .filter((g) => g.name && g.options.length > 0);

    const resolvedCategory = resolveTypedCategory(
      productDraft.categoryLabel || productDraft.category
    );

    const updatedProduct: Product = {
      ...productDraft,
      storeId: selectedStore.id,
      category: resolvedCategory.category,
      categoryLabel: resolvedCategory.categoryLabel,
      image: safeMainImg,
      extraImages: safeExtras,
      price: cleanPrice,
      costPrice: cleanCostPrice,
      originalPrice: nextOriginalPrice,
      discountPercent: cleanDiscount,
      stock: Math.max(0, Number(productDraft.stock) || 0),
      variants:
        productDraft.variants && productDraft.variants.length > 0
          ? productDraft.variants
          : getDefaultVariants(),
      customOptionGroups:
        cleanedCustomGroups.length > 0 ? cleanedCustomGroups : undefined,
      collectionTags: Array.from(nextTags),
    };
    onSaveProductEdit(updatedProduct);
    setProductSavedId(updatedProduct.id);
    window.setTimeout(() => setProductSavedId(null), 2500);
  };

  const handleQuickAdjustStock = (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    onSaveProductEdit({
      ...product,
      stock: nextStock,
      storeId: selectedStore?.id || product.storeId,
    });
    if (productDraft && productDraft.id === product.id) {
      setProductDraft({ ...productDraft, stock: nextStock });
    }
  };

  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore || !newProdName.trim()) return;
    const resolvedCategory = resolveTypedCategory(newProdCategory);
    const id = `prod-${Date.now()}`;
    const existingSkus = new Set(
      products.map((p) => (p.sku || '').trim().toUpperCase())
    );
    const sku =
      newProdSku.trim() && !existingSkus.has(newProdSku.trim().toUpperCase())
        ? newProdSku.trim().toUpperCase()
        : generateUniqueProductSku(products);
    const safeMainImg = sanitizeImageUrl(
      newProdImage,
      '/src/assets/images/prod_ceramic_tumbler_1795798107046.jpg'
    );
    const cleanPrice = Math.max(0, Number(newProdPrice) || 0);
    const cleanCostPrice = Math.max(0, Number(newProdCostPrice) || 0);
    const cleanDiscount = Math.min(99, Math.max(0, Number(newProdDiscount) || 0));
    const originalPrice =
      cleanDiscount > 0
        ? Math.round(cleanPrice / (1 - cleanDiscount / 100) / 1000) * 1000
        : undefined;

    const cleanedCustomGroups = newProdCustomGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        options: g.options.filter((o) => o.label.trim()),
      }))
      .filter((g) => g.name && g.options.length > 0);

    const created: Product = {
      id,
      sku,
      storeId: selectedStore.id,
      name: newProdName.trim(),
      nameTh: newProdName.trim(),
      nameEn: newProdName.trim(),
      nameZh: newProdName.trim(),
      category: resolvedCategory.category,
      categoryLabel: resolvedCategory.categoryLabel,
      price: cleanPrice,
      costPrice: cleanCostPrice,
      originalPrice,
      discountPercent: cleanDiscount > 0 ? cleanDiscount : undefined,
      stock: Math.max(0, Number(newProdStock) || 0),
      promotion:
        newProdPromo.trim() || selectedStore.promotion?.title || t.defaultNewProdPromo,
      image: safeMainImg,
      extraImages: newProdExtraImages,
      description: newProdDesc.trim() || t.qualityProductFromStore(selectedStore.name),
      specs: t.readyToShipDefault,
      variants:
        newProdVariants.length > 0 ? newProdVariants : getDefaultVariants(),
      customOptionGroups:
        cleanedCustomGroups.length > 0 ? cleanedCustomGroups : undefined,
      sizes:
        newProdSizes.length > 0
          ? newProdSizes
          : getDefaultSizesForCategory(resolvedCategory.category),
      collectionTags: ['new-arrival', 'promotion'],
      isAdminCreated: true,
    };

    onAddProductToStore(created);
    setShowAddProductForm(false);
    setNewProdSku(generateUniqueProductSku([created, ...products]));
    setNewProdName('');
    setNewProdCategory('');
    setNewProdCostPrice('0');
    setNewProdDiscount('0');
    setNewProdPromo('');
    setNewProdDesc('');
    setNewProdExtraImages([]);
    setNewProdVariants(
      STANDARD_PRODUCT_COLORS.slice(0, 3).map(standardColorToVariant)
    );
    setNewProdCustomGroups([]);
    setStoreFeedback(t.productAddedFeedback(created.name, selectedStore.name));
    window.setTimeout(() => setStoreFeedback(null), 3000);
  };

  const promoStatus = getPromoStatusLabel(promoStartDate, promoEndDate, t);
  const parsedPromoDiscount = Number(promoDiscount) || 0;
  const parsedNewProdDiscount = Number(newProdDiscount) || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT SIDEBAR: Store Search & Directory */}
      <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {t.storeSearchTitle} ({filteredStores.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{t.storeSearchSubtitle}</p>
          </div>
          {!isShopOwnerView && (
            <button
              type="button"
              onClick={() => setShowCreateStoreForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ສ້າງຮ້ານຄ້າ</span>
            </button>
          )}
        </div>

        {!isShopOwnerView && showCreateStoreForm && (
          <form
            onSubmit={handleCreateNewStore}
            className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2.5"
          >
            <p className="text-xs font-bold text-sky-950">ສ້າງຮ້ານຄ້າໃໝ່</p>
            <input
              type="text"
              required
              value={newStoreName}
              onChange={(e) => setNewStoreName(e.target.value)}
              placeholder="ຊື່ຮ້ານຄ້າໃໝ່..."
              className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-lg"
            />
            <input
              type="text"
              value={newStoreCity}
              onChange={(e) => setNewStoreCity(e.target.value)}
              placeholder="ເມືອງ / ສາຂາ..."
              className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-lg"
            />
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-[11px] font-semibold text-sky-800 cursor-pointer">
                <Upload className="w-3 h-3" />
                <span>ອັບໂຫຼດໂລໂກ້</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    try {
                      const url = await compressImageFileToDataUrl(f, 320, 0.85);
                      setNewStoreLogo(url);
                    } catch {
                      // ignore
                    }
                  }}
                  className="hidden"
                />
              </label>
              {newStoreLogo && (
                <span className="text-[11px] text-emerald-700 font-semibold">
                  ເລືອກໂລໂກ້ແລ້ວ
                </span>
              )}
            </div>
            <div className="flex justify-end gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateStoreForm(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                ຍົກເລີກ
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer"
              >
                ບັນທຶກຮ້ານຄ້າ
              </button>
            </div>
          </form>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={storeQuery}
            onChange={(e) => setStoreQuery(e.target.value)}
            placeholder={t.storeSearchPlaceholder}
            className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
          />
          {storeQuery && (
            <button
              type="button"
              onClick={() => setStoreQuery('')}
              aria-label={t.clearStoreSearchAria}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
          {filteredStores.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 text-center">
              {t.noStoreMatched} "{storeQuery}"
            </p>
          ) : (
            filteredStores.map((store) => {
              const isSelected = store.id === selectedStore?.id;
              const prodCount = productCountByStore[store.id] || 0;
              return (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => selectStoreForEdit(store)}
                  className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-sky-50' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <StoreLogoAvatar store={store} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-bold truncate ${
                        isSelected ? 'text-sky-950' : 'text-slate-900'
                      }`}
                    >
                      {store.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {store.city[language]} ·{' '}
                      <span className="font-mono-tabular">
                        {prodCount} {t.productsCountUnit}
                      </span>
                      {store.promotion?.discountPercent && store.promotion.discountPercent >= 30
                        ? ` · -${store.promotion.discountPercent}%`
                        : store.promotion?.title
                        ? ` · ${t.hasPromoShort}`
                        : ''}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT WORKSPACE: Store Profile + Promotion + Store Products Editor */}
      {selectedStore && (
        <div className="lg:col-span-8 space-y-6">
          {storeFeedback && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{storeFeedback}</span>
            </div>
          )}

          {uploadError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
              {uploadError}
            </div>
          )}

          {/* 1. Store Identity & Promotion Schedule Form */}
          <form
            onSubmit={handleSaveStoreForm}
            className="bg-white border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sky-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl border border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shrink-0">
                  {storeDraftLogo ? (
                    <img
                      src={storeDraftLogo}
                      alt={storeDraftName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-sky-600" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    Store ID: {selectedStore.id}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                    {t.editStoreTitlePrefix} {selectedStore.name}
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setQuickRenameValue(selectedStore.name);
                    setIsQuickRenamingStore((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>ແກ້ໄຂຊື່ຮ້ານ</span>
                </button>

                {!isShopOwnerView && onDeleteStore && stores.length > 1 && (
                  confirmDeleteStoreId === selectedStore.id ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
                      <span className="text-[11px] font-bold text-rose-800">
                        ຢືນຢັນລຶບຮ້ານນີ້?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleConfirmDeleteStore(selectedStore.id)}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        ລຶບເລີຍ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStoreId(null)}
                        className="px-2 py-1 rounded-lg bg-white text-slate-600 text-[11px] font-bold border border-slate-200 cursor-pointer"
                      >
                        ຍົກເລີກ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteStoreId(selectedStore.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ລຶບຮ້ານຄ້າ</span>
                    </button>
                  )
                )}

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{t.saveStoreBtn}</span>
                </button>
              </div>
            </div>

            {/* Quick Inline Store Rename Bar */}
            {isQuickRenamingStore && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <span className="text-xs font-extrabold text-amber-950 whitespace-nowrap">
                  ແກ້ໄຂຊື່ຮ້ານດ່ວນ:
                </span>
                <input
                  type="text"
                  value={quickRenameValue}
                  onChange={(e) => setQuickRenameValue(e.target.value)}
                  placeholder="ປ້ອນຊື່ຮ້ານຄ້າໃໝ່"
                  className="flex-1 px-3 py-1.5 text-xs sm:text-sm font-bold bg-white border border-amber-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleQuickRenameSave}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>ບັນທຶກຊື່ຮ້ານ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsQuickRenamingStore(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.storeNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={storeDraftName}
                  onChange={(e) => setStoreDraftName(e.target.value)}
                  placeholder={t.storeNamePlaceholder}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  {t.storeLogoLabel}
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadLogoBtn}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadStoreLogo}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={storeDraftLogo.startsWith('data:') ? '' : storeDraftLogo}
                    onChange={(e) => setStoreDraftLogo(e.target.value)}
                    placeholder={
                      storeDraftLogo.startsWith('data:')
                        ? t.logoUploadedPlaceholder
                        : t.logoUrlPlaceholder
                    }
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                  {storeDraftLogo && (
                    <button
                      type="button"
                      onClick={() => setStoreDraftLogo('')}
                      title={t.removeLogoTitle}
                      className="p-2 text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Store Promotion Schedule */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-sky-600" />
                  <span>{t.promoSettingsTitle}</span>
                </p>
                {promoStatus && (
                  <span className={`text-xs font-semibold ${promoStatus.cls}`}>
                    {promoStatus.text}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">
                    {t.promoTitleLabel}
                  </label>
                  <input
                    type="text"
                    value={promoTitle}
                    onChange={(e) => setPromoTitle(e.target.value)}
                    placeholder={t.promoTitlePlaceholder}
                    className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-sky-600" />
                    <span>{t.promoStartLabel}</span>
                  </label>
                  <input
                    type="date"
                    value={promoStartDate}
                    onChange={(e) => setPromoStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-rose-500" />
                    <span>{t.promoEndLabel}</span>
                  </label>
                  <input
                    type="date"
                    value={promoEndDate}
                    onChange={(e) => setPromoEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="w-full sm:max-w-[200px] space-y-1">
                  <label className="text-[11px] font-medium text-slate-500">
                    {t.promoDiscountLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={promoDiscount}
                    onChange={(e) => setPromoDiscount(e.target.value)}
                    placeholder={t.promoDiscountPlaceholder}
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
                <p
                  className={`text-[11px] leading-snug pb-1.5 ${
                    parsedPromoDiscount >= 30
                      ? 'text-emerald-700 font-semibold'
                      : 'text-slate-500'
                  }`}
                >
                  {parsedPromoDiscount >= 30
                    ? `${t.promoSlideActiveTag} (-${parsedPromoDiscount}%)`
                    : t.promoSlideHint}
                </p>
              </div>
            </div>
          </form>

          {/* 2. Store Products Manager (Add Product, Sizes, Price, Stock +/-, Photos, Save) */}
          <div className="bg-white border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {t.storeProductsTitle(selectedStore.name, storeProducts.length)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.storeProductsSubtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAddProductForm((v) => {
                    const nextOpen = !v;
                    if (nextOpen) {
                      setNewProdSku(generateUniqueProductSku(products));
                    }
                    return nextOpen;
                  });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addNewProductBtn}</span>
              </button>
            </div>

            {/* Add New Product to This Store Form */}
            {showAddProductForm && (
              <form
                onSubmit={handleCreateProductSubmit}
                className="p-5 rounded-2xl bg-[#F6FBFE] border border-sky-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-sky-950">
                    {t.addNewProductFormTitle(selectedStore.name)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddProductForm(false)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={newProdSku}
                      title="ລະຫັດສິນຄ້າສຸ່ມອັດຕະໂນມັດ (ອ່ານໄດ້ຢ່າງດຽວ ບໍ່ສາມາດແກ້ໄຂໄດ້)"
                      className="w-full pl-3 pr-8 py-2 text-xs font-mono-tabular font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-xl cursor-not-allowed select-all focus:outline-none"
                    />
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <p className="text-[10px] text-slate-500 mt-0.5 px-0.5">
                      ລະຫັດ SKU ສຸ່ມອັດຕະໂນມັດ (ອ່ານໄດ້ຢ່າງດຽວ)
                    </p>
                  </div>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder={t.productNamePlaceholder}
                    className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                  />
                  <div className="space-y-0.5">
                    <input
                      type="text"
                      required
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value)}
                      placeholder="ພິມປະເພດສິນຄ້າ (ເຊັ່ນ: ເສື້ອຜ້າ, ອຸປະກອນມືຖື...)"
                      aria-label="ປະເພດສິນຄ້າ"
                      className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                    <p className="text-[10px] text-sky-700 px-0.5">
                      ພິມຊື່ປະເພດສິນຄ້າໄດ້ອິດສະຫຼະ ບໍ່ຈຳກັດໝວດໝູ່
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500">
                      {t.priceKipLabel}
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-amber-800">
                      ລາຄາຕົ້ນທຶນ (ກີບ)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newProdCostPrice}
                      onChange={(e) => setNewProdCostPrice(e.target.value)}
                      placeholder="0"
                      className="w-full px-3 py-2 text-xs font-mono-tabular bg-amber-50/40 border border-amber-300 rounded-xl"
                    />
                    {Number(newProdPrice) > 0 && Number(newProdCostPrice) > 0 && (
                      <p className="text-[10px] font-bold text-emerald-700 font-mono-tabular">
                        ກຳໄລ/ຊິ້ນ: ₭
                        {Math.max(
                          0,
                          Number(newProdPrice) - Number(newProdCostPrice)
                        ).toLocaleString('en-US')}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500">
                      {t.stockQtyLabel}
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500">
                      {t.discountPercentLabel}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="99"
                      value={newProdDiscount}
                      onChange={(e) => setNewProdDiscount(e.target.value)}
                      placeholder={t.promoDiscountPlaceholder}
                      className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl"
                    />
                    {parsedNewProdDiscount >= 30 && (
                      <p className="text-[10px] font-semibold text-emerald-700">
                        {t.promoSlideActiveTag}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-500">
                      {t.promoTextLabel}
                    </label>
                    <input
                      type="text"
                      value={newProdPromo}
                      onChange={(e) => setNewProdPromo(e.target.value)}
                      placeholder={t.defaultNewProdPromo}
                      className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder={t.productDescPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl"
                />

                {/* Upload Product Photos for New Product */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    {t.productPhotosTitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-16 h-16 rounded-xl border border-sky-200 bg-white overflow-hidden p-1 shrink-0">
                      <img
                        src={newProdImage}
                        alt={t.mainPhotoAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    {newProdExtraImages.map((img, idx) => (
                      <div
                        key={`new-extra-${idx}`}
                        className="relative w-16 h-16 rounded-xl border border-sky-200 bg-white overflow-hidden p-1 shrink-0"
                      >
                        <img
                          src={img}
                          alt={`${t.extraPhotoAlt} ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewProdExtraImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={t.removeExtraPhotoAria}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}

                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t.changeMainPhotoBtn}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => handleUploadProductPrimaryImage(e, 'create')}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{t.addExtraPhotosBtn}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => handleUploadProductExtraImage(e, 'create')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Sizes / Dimensions Builder for New Product */}
                <div className="space-y-2 pt-2 border-t border-sky-100">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-sky-600" />
                    <span>
                      {t.sizesTitle} ({newProdSizes.length})
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {newProdSizes.map((sz) => (
                      <div
                        key={sz.id}
                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-xs"
                      >
                        <span className="font-bold text-slate-900">{sz.label}</span>
                        <span className="text-slate-500">{sz.dimensionText}</span>
                        {sz.priceDelta > 0 && (
                          <span className="font-mono-tabular text-sky-700">
                            +{formatPrice(sz.priceDelta)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setNewProdSizes((prev) => prev.filter((s) => s.id !== sz.id))
                          }
                          aria-label={t.removeSizeAria}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={createSizeLabel}
                      onChange={(e) => setCreateSizeLabel(e.target.value)}
                      placeholder={t.newSizeLabelPlaceholder}
                      className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={createSizeDim}
                      onChange={(e) => setCreateSizeDim(e.target.value)}
                      placeholder={t.newSizeDimPlaceholder}
                      className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                    />
                    <input
                      type="number"
                      min="0"
                      value={createSizeDelta}
                      onChange={(e) => setCreateSizeDelta(e.target.value)}
                      placeholder={t.newSizeDeltaPlaceholder}
                      className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!createSizeLabel.trim()) return;
                        setNewProdSizes((prev) => [
                          ...prev,
                          {
                            id: `sz-${Date.now()}`,
                            label: createSizeLabel.trim(),
                            dimensionText: createSizeDim.trim() || t.defaultSizeDim,
                            priceDelta: Math.max(0, Number(createSizeDelta) || 0),
                            scaleFactor: 1,
                          },
                        ]);
                        setCreateSizeLabel('');
                        setCreateSizeDim('');
                        setCreateSizeDelta('0');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg"
                    >
                      {t.addSizeBtn}
                    </button>
                  </div>
                </div>

                {/* 12 Standard Colors & Custom Option Groups for New Product */}
                <ColorAndCustomOptionsEditor
                  variants={newProdVariants}
                  onChangeVariants={setNewProdVariants}
                  customGroups={newProdCustomGroups}
                  onChangeCustomGroups={setNewProdCustomGroups}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddProductForm(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{t.saveNewProductBtn}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Products List in Selected Store */}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {storeProducts.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  {t.noProductsInStore}
                </p>
              ) : (
                storeProducts.map((product) => {
                  const isEditing = editingProductId === product.id && productDraft;
                  const wasSaved = productSavedId === product.id;
                  const displayName = getLocalizedProductName(product, language);

                  return (
                    <div key={product.id} className="bg-white">
                      {/* Compact Product Summary Row */}
                      <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 p-1 overflow-hidden shrink-0">
                            <img
                              src={product.image}
                              alt={displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                              <span className="font-mono-tabular font-bold text-sky-800">
                                {product.sku}
                              </span>
                              <span>·</span>
                              <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-100 text-sky-800 font-semibold">
                                {getLocalizedCategoryLabel(
                                  product.category,
                                  language,
                                  product.categoryLabel
                                )}
                              </span>
                              <span>·</span>
                              <span>
                                {product.sizes?.length || 3} {t.sizesUnit}
                              </span>
                              {product.extraImages && product.extraImages.length > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    {product.extraImages.length + 1} {t.photosUnit}
                                  </span>
                                </>
                              )}
                              {product.discountPercent && product.discountPercent >= 30 && (
                                <>
                                  <span>·</span>
                                  <span className="font-bold text-rose-600 font-mono-tabular">
                                    -{product.discountPercent}%
                                  </span>
                                </>
                              )}
                            </div>
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {displayName}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <p className="text-xs font-mono-tabular text-sky-900 font-semibold">
                                {formatPrice(product.price)}
                              </p>
                              {(product.costPrice || 0) > 0 && (
                                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                                  ຕົ້ນທຶນ: ₭{(product.costPrice || 0).toLocaleString('en-US')} · ກຳໄລ: ₭
                                  {Math.max(0, product.price - (product.costPrice || 0)).toLocaleString('en-US')}
                                </span>
                              )}
                              {product.customOptionGroups && product.customOptionGroups.length > 0 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800">
                                  {product.customOptionGroups.length} ກຸ່ມຕົວເລືອກ
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Quick Stock +/- Controls & Edit Toggle */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(product, -1)}
                              aria-label={t.decreaseStockAria}
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 py-1.5 text-xs font-mono-tabular font-bold text-slate-900 bg-white min-w-[60px] text-center">
                              {t.stockPrefix} {product.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(product, 1)}
                              aria-label={t.increaseStockAria}
                              className="px-2.5 py-1.5 text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              isEditing
                                ? (setEditingProductId(null), setProductDraft(null))
                                : startEditingProduct(product)
                            }
                            className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                              isEditing
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200'
                            }`}
                          >
                            {isEditing ? t.closeEditorBtn : t.editProductBtn}
                          </button>

                          {onDeleteProduct &&
                            (confirmDeleteProductId === product.id ? (
                              <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-50 border border-rose-200">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProduct(product.id);
                                    setConfirmDeleteProductId(null);
                                    if (editingProductId === product.id) {
                                      setEditingProductId(null);
                                      setProductDraft(null);
                                    }
                                  }}
                                  className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                                >
                                  ຢືນຢັນລົບ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(null)}
                                  className="px-2 py-1 rounded-lg bg-white text-slate-600 text-[11px] font-semibold border border-slate-200"
                                >
                                  ຍົກເລີກ
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(product.id)}
                                title="ລົບສິນຄ້າ"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>ລົບສິນຄ້າ</span>
                              </button>
                            ))}
                        </div>
                      </div>

                      {/* Expanded Product Editor */}
                      {isEditing && productDraft && (
                        <div className="px-4 pb-5 pt-2 bg-[#F8FCFF] border-t border-sky-100 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                                <span>{t.skuLabel}</span>
                                <Lock className="w-3 h-3 text-slate-400" />
                              </label>
                              <input
                                type="text"
                                readOnly
                                tabIndex={-1}
                                value={productDraft.sku}
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed focus:outline-none"
                              />
                            </div>
                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.productNameLabel}
                              </label>
                              <input
                                type="text"
                                value={productDraft.name}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    name: e.target.value,
                                    nameTh: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-sky-800">
                                ປະເພດສິນຄ້າ (ພິມເອງໄດ້)
                              </label>
                              <input
                                type="text"
                                value={productDraft.categoryLabel || ''}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    categoryLabel: e.target.value,
                                    category: (e.target.value.trim() ||
                                      productDraft.category) as Exclude<
                                      ProductCategory,
                                      'all'
                                    >,
                                  })
                                }
                                placeholder="ພິມຊື່ປະເພດສິນຄ້າ..."
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg focus:outline-none focus:border-sky-500"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.priceKipLabel}
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={productDraft.price}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    price: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] font-semibold text-amber-800">
                                ລາຄາຕົ້ນທຶນ (ກີບ)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={productDraft.costPrice ?? 0}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    costPrice: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-amber-50/40 border border-amber-300 rounded-lg"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.stockQtyLabel}
                              </label>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProductDraft({
                                      ...productDraft,
                                      stock: Math.max(0, productDraft.stock - 1),
                                    })
                                  }
                                  className="px-2.5 py-1.5 text-xs font-bold bg-white border border-sky-200 rounded-lg hover:bg-sky-50"
                                >
                                  -1
                                </button>
                                <input
                                  type="number"
                                  min="0"
                                  value={productDraft.stock}
                                  onChange={(e) =>
                                    setProductDraft({
                                      ...productDraft,
                                      stock: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono-tabular text-center bg-white border border-sky-200 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProductDraft({
                                      ...productDraft,
                                      stock: productDraft.stock + 1,
                                    })
                                  }
                                  className="px-2.5 py-1.5 text-xs font-bold bg-white border border-sky-200 rounded-lg hover:bg-sky-50"
                                >
                                  +1
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.discountPercentLabel}
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="99"
                                value={productDraft.discountPercent || 0}
                                onChange={(e) => {
                                  const disc = Math.min(
                                    99,
                                    Math.max(0, Number(e.target.value) || 0)
                                  );
                                  setProductDraft({
                                    ...productDraft,
                                    discountPercent: disc > 0 ? disc : undefined,
                                  });
                                }}
                                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                              />
                              {(productDraft.discountPercent || 0) >= 30 && (
                                <p className="text-[10px] font-semibold text-emerald-700">
                                  {t.promoSlideActiveTag}
                                </p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <label className="text-[11px] font-medium text-slate-500">
                                {t.promoBadgeLabel}
                              </label>
                              <input
                                type="text"
                                value={productDraft.promotion}
                                onChange={(e) =>
                                  setProductDraft({
                                    ...productDraft,
                                    promotion: e.target.value,
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                            </div>
                          </div>

                          {/* Product Photos Manager */}
                          <div className="space-y-2 pt-2 border-t border-sky-100">
                            <p className="text-xs font-bold text-slate-800">
                              {t.managePhotosTitle}
                            </p>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <div className="relative w-16 h-16 rounded-xl border-2 border-sky-400 bg-white p-1 overflow-hidden">
                                <img
                                  src={productDraft.image}
                                  alt={t.mainPhotoAlt}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                                <span className="absolute bottom-0 inset-x-0 bg-sky-900/80 text-white text-[9px] text-center py-0.5">
                                  {t.mainPhotoTag}
                                </span>
                              </div>

                              {(productDraft.extraImages || []).map((imgUrl, idx) => (
                                <div
                                  key={`extra-${idx}`}
                                  className="relative w-16 h-16 rounded-xl border border-slate-200 bg-white p-1 overflow-hidden"
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`${t.extraPhotoAlt} ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProductDraft({
                                        ...productDraft,
                                        extraImages: (productDraft.extraImages || []).filter(
                                          (_, i) => i !== idx
                                        ),
                                      })
                                    }
                                    aria-label={t.removeExtraPhotoAria}
                                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              ))}

                              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>{t.changeMainPhotoBtn}</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  onChange={(e) => handleUploadProductPrimaryImage(e, 'edit')}
                                  className="hidden"
                                />
                              </label>

                              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                                <ImagePlus className="w-3.5 h-3.5" />
                                <span>{t.addExtraPhotosBtn}</span>
                                <input
                                  type="file"
                                  multiple
                                  accept="image/png,image/jpeg,image/webp,image/gif"
                                  onChange={(e) => handleUploadProductExtraImage(e, 'edit')}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          </div>

                          {/* Sizes & Dimensions Manager */}
                          <div className="space-y-2.5 pt-2 border-t border-sky-100">
                            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <Ruler className="w-3.5 h-3.5 text-sky-600" />
                              <span>
                                {t.addSizesTitle} ({productDraft.sizes?.length || 0})
                              </span>
                            </p>

                            <div className="space-y-2">
                              {(productDraft.sizes || []).map((sz, idx) => (
                                <div
                                  key={sz.id}
                                  className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-slate-200"
                                >
                                  <input
                                    type="text"
                                    value={sz.label}
                                    onChange={(e) => {
                                      const next = [...(productDraft.sizes || [])];
                                      next[idx] = { ...sz, label: e.target.value };
                                      setProductDraft({ ...productDraft, sizes: next });
                                    }}
                                    placeholder={t.sizeShortPlaceholder}
                                    className="col-span-3 px-2 py-1 text-xs font-bold border border-slate-200 rounded-lg"
                                  />
                                  <input
                                    type="text"
                                    value={sz.dimensionText}
                                    onChange={(e) => {
                                      const next = [...(productDraft.sizes || [])];
                                      next[idx] = { ...sz, dimensionText: e.target.value };
                                      setProductDraft({ ...productDraft, sizes: next });
                                    }}
                                    placeholder={t.dimShortPlaceholder}
                                    className="col-span-5 px-2 py-1 text-xs border border-slate-200 rounded-lg"
                                  />
                                  <input
                                    type="number"
                                    min="0"
                                    value={sz.priceDelta}
                                    onChange={(e) => {
                                      const next = [...(productDraft.sizes || [])];
                                      next[idx] = {
                                        ...sz,
                                        priceDelta: Math.max(0, Number(e.target.value) || 0),
                                      };
                                      setProductDraft({ ...productDraft, sizes: next });
                                    }}
                                    placeholder={t.deltaShortPlaceholder}
                                    className="col-span-3 px-2 py-1 text-xs font-mono-tabular border border-slate-200 rounded-lg text-right"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProductDraft({
                                        ...productDraft,
                                        sizes: (productDraft.sizes || []).filter(
                                          (s) => s.id !== sz.id
                                        ),
                                      })
                                    }
                                    aria-label={t.removeSizeAria}
                                    className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <input
                                type="text"
                                value={newSizeLabel}
                                onChange={(e) => setNewSizeLabel(e.target.value)}
                                placeholder={t.editSizeLabelPlaceholder}
                                className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                              <input
                                type="text"
                                value={newSizeDim}
                                onChange={(e) => setNewSizeDim(e.target.value)}
                                placeholder={t.editSizeDimPlaceholder}
                                className="px-2.5 py-1.5 text-xs bg-white border border-sky-200 rounded-lg"
                              />
                              <input
                                type="number"
                                min="0"
                                value={newSizePriceDelta}
                                onChange={(e) => setNewSizePriceDelta(e.target.value)}
                                placeholder={t.editSizeDeltaPlaceholder}
                                className="px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                              />
                              <button
                                type="button"
                                onClick={handleAddSizeToDraft}
                                className="px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-100 hover:bg-sky-200 rounded-lg"
                              >
                                {t.addSizeBtn}
                              </button>
                            </div>
                          </div>

                          {/* 12 Standard Colors & Custom Option Groups Manager */}
                          <ColorAndCustomOptionsEditor
                            variants={productDraft.variants || []}
                            onChangeVariants={(nextVariants) =>
                              setProductDraft({
                                ...productDraft,
                                variants: nextVariants,
                              })
                            }
                            customGroups={productDraft.customOptionGroups || []}
                            onChangeCustomGroups={(nextGroups) =>
                              setProductDraft({
                                ...productDraft,
                                customOptionGroups: nextGroups,
                              })
                            }
                          />

                          {/* Save Product Action */}
                          <div className="flex items-center justify-between gap-3 pt-3 border-t border-sky-100">
                            {wasSaved ? (
                              <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                                <Check className="w-4 h-4" />
                                {t.productSavedInline}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500">
                                {t.productSaveHint}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={handleSaveProductDraft}
                              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{t.saveProductEditBtn}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
