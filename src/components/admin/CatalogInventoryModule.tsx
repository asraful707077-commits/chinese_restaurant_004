import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import type { CategoryMeta, IngredientRecord, MenuItem, PurchaseRecord, SupplierRecord } from '../../types';
import { apiRequest, getAdminToken } from '../../lib/api';
import { AdminPanelCard, AdminSearchInput, ExportBtn, downloadWithAuth, fmtMoney } from './adminNav';

const EMPTY_DISH = {
  name: '',
  chineseName: '',
  category: 'chefs-signature',
  description: '',
  price: 28,
  costPrice: 9,
  discountPrice: '' as string | number,
  image: '',
  artVariant: 'celadon' as MenuItem['artVariant'],
  ingredients: '',
  dietary: [] as MenuItem['dietary'],
  spiceLevel: 0 as 0 | 1 | 2 | 3,
  featured: false,
  popular: false,
  seasonal: false,
  available: true,
  prepTimeMins: 16,
};

export function CatalogInventoryModule({
  section,
  dark,
  menu,
  categories,
  onMutated,
}: {
  section: string;
  dark: boolean;
  menu: MenuItem[];
  categories: CategoryMeta[];
  onMutated: () => void;
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_DISH);
  const [msg, setMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const [catForm, setCatForm] = useState({ name: '', chineseName: '', description: '' });
  const [ingredients, setIngredients] = useState<IngredientRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [newIng, setNewIng] = useState({ name: '', sku: '', category: 'Pantry', unit: 'kg', stockQty: 10, reorderLevel: 4, unitCost: 20, supplierName: 'Hudson Heritage Poultry', autoDisableDish: true });
  const [purchaseForm, setPurchaseForm] = useState({ supplierId: 'sup-1', ingredientId: 'ing-duck', quantity: 5, totalCost: 130 });

  const loadInv = useCallback(async () => {
    try {
      const r = await apiRequest<{ ingredients: IngredientRecord[]; suppliers: SupplierRecord[]; purchases: PurchaseRecord[] }>('/api/admin/inventory', { useAdminToken: true });
      setIngredients(r.ingredients);
      setSuppliers(r.suppliers);
      setPurchases(r.purchases);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (section === 'ingredients' || section === 'inventory') loadInv();
  }, [section, loadInv]);

  const flash = (m: string) => {
    setMsg(m);
    window.setTimeout(() => setMsg(''), 3000);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await apiRequest<{ url: string }>('/api/admin/upload', {
          method: 'POST',
          useAdminToken: true,
          body: JSON.stringify({ filename: file.name, dataUrl: String(reader.result) }),
        });
        setForm((p) => ({ ...p, image: res.url }));
        flash('Photo uploaded successfully.');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploading(false);
    }
  };

  const handleSaveDish = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      chineseName: form.chineseName,
      category: form.category,
      description: form.description,
      price: Number(form.price),
      costPrice: Number(form.costPrice) || 0,
      discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
      image: form.image || undefined,
      artVariant: form.artVariant,
      ingredients: form.ingredients.split(',').map((s) => s.trim()).filter(Boolean),
      dietary: form.dietary,
      spiceLevel: form.spiceLevel,
      featured: form.featured,
      popular: form.popular,
      seasonal: form.seasonal,
      available: form.available,
      prepTimeMins: Number(form.prepTimeMins) || 15,
    };

    if (editingId) {
      await apiRequest(`/api/admin/menu/${editingId}`, { method: 'PUT', useAdminToken: true, body: JSON.stringify(payload) });
      flash(`Updated "${form.name}".`);
    } else {
      await apiRequest('/api/admin/menu', { method: 'POST', useAdminToken: true, body: JSON.stringify(payload) });
      flash(`Created "${form.name}".`);
    }
    setEditingId(null);
    setForm(EMPTY_DISH);
    onMutated();
  };

  const toggleDishField = async (dish: MenuItem, field: 'available' | 'featured' | 'seasonal') => {
    await apiRequest(`/api/admin/menu/${dish.id}`, {
      method: 'PUT',
      useAdminToken: true,
      body: JSON.stringify({ [field]: !dish[field] }),
    });
    onMutated();
  };

  const deleteDish = async (id: string) => {
    await apiRequest(`/api/admin/menu/${id}`, { method: 'DELETE', useAdminToken: true });
    flash('Dish removed.');
    onMutated();
  };

  const startEdit = (d: MenuItem) => {
    setEditingId(d.id);
    setForm({
      name: d.name,
      chineseName: d.chineseName,
      category: d.category,
      description: d.description,
      price: d.price,
      costPrice: d.costPrice ?? Number((d.price * 0.31).toFixed(2)),
      discountPrice: d.discountPrice ?? '',
      image: d.image || '',
      artVariant: d.artVariant,
      ingredients: d.ingredients.join(', '),
      dietary: d.dietary,
      spiceLevel: d.spiceLevel,
      featured: d.featured,
      popular: d.popular,
      seasonal: d.seasonal,
      available: d.available,
      prepTimeMins: d.prepTimeMins,
    });
  };

  // ------------------- ADD / EDIT DISH -------------------
  if (section === 'add-dish' || editingId) {
    return (
      <AdminPanelCard
        dark={dark}
        title={editingId ? `Editing Dish: ${form.name}` : 'Add New Menu Dish'}
        subtitle="Set pricing, food cost (used for honest profit analytics), dietary markers, photo, and prep time."
        action={editingId ? <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_DISH); }} className="text-xs text-slate-400 hover:underline">Cancel Edit</button> : undefined}
      >
        {msg && <div className="mb-4 rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">{msg}</div>}
        <form onSubmit={handleSaveDish} className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Dish Name</label>
            <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Chinese Name</label>
            <input value={form.chineseName} onChange={(e) => setForm((p) => ({ ...p, chineseName: e.target.value }))} className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Category</label>
            <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Price ($)</label>
              <input required type="number" step="0.01" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))} className={`mt-1 h-10 w-full rounded-xl border px-2 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Cost ($)</label>
              <input type="number" step="0.01" value={form.costPrice} onChange={(e) => setForm((p) => ({ ...p, costPrice: Number(e.target.value) }))} className={`mt-1 h-10 w-full rounded-xl border px-2 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Promo ($)</label>
              <input type="number" step="0.01" value={form.discountPrice} onChange={(e) => setForm((p) => ({ ...p, discountPrice: e.target.value }))} placeholder="Opt." className={`mt-1 h-10 w-full rounded-xl border px-2 text-xs font-mono-num ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="text-[11px] font-semibold text-slate-500">Description</label>
            <textarea required rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className={`mt-1 w-full rounded-xl border p-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Ingredients (comma separated)</label>
            <input value={form.ingredients} onChange={(e) => setForm((p) => ({ ...p, ingredients: e.target.value }))} className={`mt-1 h-10 w-full rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500">Image URL or Upload</label>
            <div className="mt-1 flex gap-2">
              <input value={form.image} onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))} placeholder="/uploads/..." className={`h-10 flex-1 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <label className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-medium ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'}`}>
                <Upload className="h-3.5 w-3.5" /> {uploading ? '...' : 'Upload'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
              </label>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 md:col-span-2">
            {(['available', 'featured', 'popular', 'seasonal'] as const).map((flag) => (
              <label key={flag} className="flex items-center gap-2 text-xs font-medium capitalize">
                <input type="checkbox" checked={form[flag]} onChange={(e) => setForm((p) => ({ ...p, [flag]: e.target.checked }))} />
                {flag}
              </label>
            ))}
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500">
              <Check className="h-4 w-4" /> {editingId ? 'Save Dish Changes' : 'Create Dish'}
            </button>
          </div>
        </form>
      </AdminPanelCard>
    );
  }

  // ------------------- CATEGORIES CRUD -------------------
  if (section === 'categories') {
    const addCat = async (e: FormEvent) => {
      e.preventDefault();
      await apiRequest('/api/admin/categories', { method: 'POST', useAdminToken: true, body: JSON.stringify(catForm) });
      setCatForm({ name: '', chineseName: '', description: '' });
      onMutated();
      flash('Category created.');
    };
    const removeCat = async (id: string) => {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', useAdminToken: true });
      onMutated();
    };
    return (
      <div className="space-y-6">
        <AdminPanelCard dark={dark} title="Menu Categories" subtitle="Manage all culinary chapters shown in navigation, category explorer, and filters.">
          {msg && <div className="mb-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">{msg}</div>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => {
              const count = menu.filter((m) => m.category === c.id).length;
              return (
                <div key={c.id} className={`flex items-start justify-between gap-2 rounded-xl border p-4 ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <p className="text-sm font-semibold">{c.name} <span className="text-slate-400">· {c.chineseName}</span></p>
                    <p className="mt-1 text-xs text-slate-400">{c.description}</p>
                    <p className="mt-2 font-mono-num text-[11px] font-semibold text-emerald-600">{count} dishes</p>
                  </div>
                  <button type="button" onClick={() => removeCat(c.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              );
            })}
          </div>
        </AdminPanelCard>
        <AdminPanelCard dark={dark} title="Add New Category">
          <form onSubmit={addCat} className="grid gap-3 sm:grid-cols-4">
            <input required placeholder="Category name" value={catForm.name} onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input placeholder="Chinese name" value={catForm.chineseName} onChange={(e) => setCatForm((p) => ({ ...p, chineseName: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <input placeholder="Short description" value={catForm.description} onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
            <button type="submit" className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Create</button>
          </form>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- INGREDIENTS & INVENTORY -------------------
  if (section === 'ingredients' || section === 'inventory') {
    const adjustStock = async (id: string, delta: number) => {
      const res = await apiRequest<{ disabledDishes: string[] }>(`/api/admin/inventory/ingredients/${id}`, {
        method: 'PATCH',
        useAdminToken: true,
        body: JSON.stringify({ adjustDelta: delta }),
      });
      if (res.disabledDishes?.length) {
        flash(`Auto-paused dishes out of stock: ${res.disabledDishes.join(', ')}`);
      }
      await loadInv();
      onMutated();
    };
    const addIngredient = async (e: FormEvent) => {
      e.preventDefault();
      await apiRequest('/api/admin/inventory/ingredients', { method: 'POST', useAdminToken: true, body: JSON.stringify(newIng) });
      setNewIng({ name: '', sku: '', category: 'Pantry', unit: 'kg', stockQty: 10, reorderLevel: 4, unitCost: 20, supplierName: 'Hudson Heritage Poultry', autoDisableDish: true });
      await loadInv();
      flash('Ingredient added.');
    };
    const recordPurchase = async (e: FormEvent) => {
      e.preventDefault();
      await apiRequest('/api/admin/inventory/purchases', { method: 'POST', useAdminToken: true, body: JSON.stringify(purchaseForm) });
      await loadInv();
      flash('Purchase recorded and expense logged to Finance.');
    };
    return (
      <div className="space-y-6">
        <AdminPanelCard
          dark={dark}
          title="Ingredient Stock & Auto-Availability Sync"
          subtitle="When stock drops to 0, linked dishes with auto-disable enabled automatically pause on the live menu."
          action={<ExportBtn dark={dark} label="Export CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=inventory', 'qinglin-inventory.csv', getAdminToken())} />}
        >
          {msg && <div className="mb-3 rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300">{msg}</div>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Ingredient</th>
                  <th className="py-2 pr-3">Supplier</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Unit Cost</th>
                  <th className="py-2 pr-3">Auto-Pause</th>
                  <th className="py-2 text-right">Adjust</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((i) => {
                  const low = i.stockQty <= i.reorderLevel;
                  return (
                    <tr key={i.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                      <td className="py-2.5 pr-3 font-mono-num text-slate-400">{i.sku}</td>
                      <td className="py-2.5 pr-3 font-medium">{i.name}</td>
                      <td className="py-2.5 pr-3 text-slate-400">{i.supplierName}</td>
                      <td className={`py-2.5 pr-3 font-mono-num font-bold ${low ? 'text-rose-500' : 'text-emerald-600'}`}>{i.stockQty} {i.unit}</td>
                      <td className="py-2.5 pr-3 font-mono-num">{fmtMoney(i.unitCost)}</td>
                      <td className="py-2.5 pr-3">{i.autoDisableDish ? 'Enabled' : 'Manual'}</td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => adjustStock(i.id, -1)} className={`rounded border px-2 py-0.5 text-xs ${dark ? 'border-slate-700' : 'border-slate-300'}`}>-1</button>
                          <button type="button" onClick={() => adjustStock(i.id, 1)} className="rounded bg-emerald-600 px-2 py-0.5 text-xs text-white">+1</button>
                          <button type="button" onClick={() => adjustStock(i.id, 5)} className="rounded bg-indigo-600 px-2 py-0.5 text-xs text-white">+5</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </AdminPanelCard>

        <div className="grid gap-6 lg:grid-cols-2">
          <AdminPanelCard dark={dark} title="Add Ingredient Record">
            <form onSubmit={addIngredient} className="grid gap-2.5 sm:grid-cols-2">
              <input required placeholder="Ingredient name" value={newIng.name} onChange={(e) => setNewIng((p) => ({ ...p, name: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <input required placeholder="SKU" value={newIng.sku} onChange={(e) => setNewIng((p) => ({ ...p, sku: e.target.value }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <input type="number" step="0.1" placeholder="Initial stock" value={newIng.stockQty} onChange={(e) => setNewIng((p) => ({ ...p, stockQty: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <input type="number" step="0.1" placeholder="Reorder level" value={newIng.reorderLevel} onChange={(e) => setNewIng((p) => ({ ...p, reorderLevel: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <button type="submit" className="sm:col-span-2 h-9 rounded-xl bg-emerald-600 text-xs font-semibold text-white">Add Ingredient</button>
            </form>
          </AdminPanelCard>

          <AdminPanelCard dark={dark} title="Record Supplier Purchase (Logs Expense)">
            <form onSubmit={recordPurchase} className="grid gap-2.5 sm:grid-cols-2">
              <select value={purchaseForm.supplierId} onChange={(e) => setPurchaseForm((p) => ({ ...p, supplierId: e.target.value }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={purchaseForm.ingredientId} onChange={(e) => setPurchaseForm((p) => ({ ...p, ingredientId: e.target.value }))} className={`h-9 rounded-xl border px-2 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`}>
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
              <input type="number" step="0.1" placeholder="Qty" value={purchaseForm.quantity} onChange={(e) => setPurchaseForm((p) => ({ ...p, quantity: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <input type="number" step="0.01" placeholder="Total Cost ($)" value={purchaseForm.totalCost} onChange={(e) => setPurchaseForm((p) => ({ ...p, totalCost: Number(e.target.value) }))} className={`h-9 rounded-xl border px-3 text-xs ${dark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'}`} />
              <button type="submit" className="sm:col-span-2 h-9 rounded-xl bg-indigo-600 text-xs font-semibold text-white">Restock & Record Purchase</button>
            </form>
          </AdminPanelCard>
        </div>

        <AdminPanelCard dark={dark} title="Recent Purchase History & Suppliers">
          <div className="grid gap-4 lg:grid-cols-2 text-xs">
            <div>
              <p className="mb-2 font-semibold text-slate-400">Purchase Ledger</p>
              {purchases.slice(0, 6).map((p) => (
                <div key={p.id} className={`flex justify-between border-b py-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span>{p.quantity} {p.unit} {p.ingredientName} ({p.supplierName})</span>
                  <span className="font-mono-num font-semibold">{fmtMoney(p.totalCost)}</span>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-2 font-semibold text-slate-400">Verified Suppliers</p>
              {suppliers.map((s) => (
                <div key={s.id} className={`flex justify-between border-b py-2 ${dark ? 'border-slate-800' : 'border-slate-100'}`}>
                  <span><strong>{s.name}</strong> · {s.category}</span>
                  <span className="text-slate-400">{s.leadTimeDays}d lead</span>
                </div>
              ))}
            </div>
          </div>
        </AdminPanelCard>
      </div>
    );
  }

  // ------------------- VARIATIONS & ADD-ONS -------------------
  if (section === 'variations' || section === 'addons') {
    const withVars = menu.filter((m) => (m.customizations?.length || 0) > 0);
    return (
      <AdminPanelCard
        dark={dark}
        title={section === 'variations' ? 'Food Variations & Customization Groups' : 'Add-ons & Extras'}
        subtitle="Serving sizes, spice levels, and premium pairings configured per dish."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {withVars.map((d) => (
            <div key={d.id} className={`rounded-xl border p-4 text-xs ${dark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                <p className="font-semibold">{d.name}</p>
                <button type="button" onClick={() => startEdit(d)} className="text-emerald-600 hover:underline">Edit Dish</button>
              </div>
              {d.customizations?.map((g) => (
                <div key={g.id} className="mt-2.5">
                  <p className="font-medium text-slate-400">{g.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {g.options.map((o) => (
                      <span key={o.id} className={`rounded-lg border px-2 py-0.5 text-[11px] ${dark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
                        {o.label} {o.priceDelta > 0 ? `(+${fmtMoney(o.priceDelta)})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </AdminPanelCard>
    );
  }

  // ------------------- ALL FOOD ITEMS / AVAILABILITY / FEATURED -------------------
  const filtered = menu.filter((m) => `${m.name} ${m.chineseName} ${m.category}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <AdminPanelCard
      dark={dark}
      title={section === 'availability' ? 'Availability Quick-Toggle Matrix' : section === 'featured-dishes' ? 'Featured Dishes Control' : 'All Menu Food Items'}
      subtitle={`${filtered.length} dishes · Real-time sync with customer website.`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-56"><AdminSearchInput dark={dark} value={search} onChange={setSearch} placeholder="Search dish..." /></div>
          <ExportBtn dark={dark} label="CSV" onClick={() => downloadWithAuth('/api/admin/reports/export?type=menu', 'qinglin-menu.csv', getAdminToken())} />
        </div>
      }
    >
      {msg && <div className="mb-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">{msg}</div>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className={`border-b text-[11px] uppercase ${dark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
              <th className="py-2 pr-3">Dish</th>
              <th className="py-2 pr-3">Category</th>
              <th className="py-2 pr-3 text-right">Price</th>
              <th className="py-2 pr-3 text-right">Cost</th>
              <th className="py-2 pr-3 text-center">Available</th>
              <th className="py-2 pr-3 text-center">Featured</th>
              <th className="py-2 pr-3 text-center">Seasonal</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((d) => (
              <tr key={d.id} className={`border-b last:border-0 ${dark ? 'border-slate-800/60' : 'border-slate-100'}`}>
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2.5">
                    {d.image ? (
                      <img src={d.image} alt={d.name} className="h-9 w-9 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-[10px] font-bold text-white">{d.chineseName.slice(0, 1) || '菜'}</div>
                    )}
                    <div>
                      <div className="font-medium">{d.name}</div>
                      <div className="text-[11px] text-slate-400">{d.chineseName}</div>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 pr-3 text-slate-400">{d.category}</td>
                <td className="py-2.5 pr-3 text-right font-mono-num font-semibold">{fmtMoney(d.discountPrice ?? d.price)}</td>
                <td className="py-2.5 pr-3 text-right font-mono-num text-slate-400">{fmtMoney(d.costPrice ?? d.price * 0.31)}</td>
                <td className="py-2.5 pr-3 text-center">
                  <button type="button" onClick={() => toggleDishField(d, 'available')} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${d.available ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-500'}`}>
                    {d.available ? 'In Stock' : 'Paused'}
                  </button>
                </td>
                <td className="py-2.5 pr-3 text-center">
                  <button type="button" onClick={() => toggleDishField(d, 'featured')} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${d.featured ? 'bg-indigo-500/15 text-indigo-600' : 'bg-slate-200 text-slate-500 dark:bg-slate-800'}`}>
                    {d.featured ? 'Yes' : 'No'}
                  </button>
                </td>
                <td className="py-2.5 pr-3 text-center">
                  <button type="button" onClick={() => toggleDishField(d, 'seasonal')} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${d.seasonal ? 'bg-amber-500/15 text-amber-600' : 'bg-slate-200 text-slate-500 dark:bg-slate-800'}`}>
                    {d.seasonal ? 'Yes' : 'No'}
                  </button>
                </td>
                <td className="py-2.5 text-right">
                  <div className="inline-flex gap-2">
                    <button type="button" onClick={() => startEdit(d)} className="text-slate-400 hover:text-emerald-600"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => deleteDish(d.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminPanelCard>
  );
}
