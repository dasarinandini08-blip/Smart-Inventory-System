import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, PencilIcon, TrashIcon, MagnifyingGlassIcon, QrCodeIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination, EmptyState } from "../components/UI";
import { fmt, fmtNum, stockBadgeClass } from "../utils/format";
import toast from "react-hot-toast";

const EMPTY = {
  name: "", sku: "", barcode: "", description: "", category_id: "",
  supplier_id: "", unit_price: "", cost_price: "", quantity: "",
  reorder_level: "10", reorder_qty: "50", unit: "unit", location: "",
};

export default function ProductsPage() {
  const [products,   setProducts]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers,  setSuppliers]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search,     setSearch]     = useState("");
  const [catFilter,  setCatFilter]  = useState("");
  const [statusFilter, setStatus]   = useState("");
  const [modal,      setModal]      = useState(false);
  const [editItem,   setEditItem]   = useState(null);
  const [form,       setForm]       = useState(EMPTY);
  const [saving,     setSaving]     = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (search)     params.set("search", search);
    if (catFilter)  params.set("category_id", catFilter);
    if (statusFilter) params.set("status", statusFilter);
    api.get(`/products?${params}`).then(({ data }) => {
      setProducts(data.products);
      setTotalPages(data.pages);
    }).catch(() => toast.error("Failed to load products"))
      .finally(() => setLoading(false));
  }, [page, search, catFilter, statusFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/categories").then(({ data }) => setCategories(data.categories || []));
    api.get("/suppliers?limit=100").then(({ data }) => setSuppliers(data.suppliers || []));
  }, []);

  const openCreate = () => { setEditItem(null); setForm(EMPTY); setModal(true); };
  const openEdit   = (p) => {
    setEditItem(p);
    setForm({ ...p, category_id: p.category_id || "", supplier_id: p.supplier_id || "" });
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await api.put(`/products/${editItem.id}`, form);
        toast.success("Product updated");
      } else {
        await api.post("/products", form);
        toast.success("Product created");
      }
      setModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Save failed");
    } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    await api.delete(`/products/${id}`);
    toast.success("Product deleted");
    load();
  };

  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products"
        subtitle={`${fmtNum(products.length)} products shown`}
        actions={
          <button onClick={openCreate} className="btn-primary">
            <PlusIcon className="w-4 h-4" /> Add Product
          </button>
        }
      />

      {/* Filters */}
      <div className="card py-3 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search name, SKU, barcode…" className="input pl-9 py-1.5"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="input w-40 py-1.5" value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input w-36 py-1.5" value={statusFilter} onChange={e => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      {/* Table */}
      <div className="card p-0">
        {loading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : products.length === 0 ? (
          <EmptyState icon={QrCodeIcon} title="No products found" description="Try adjusting your search or filters." />
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Product</th><th>SKU</th><th>Category</th>
                    <th>Qty</th><th>Unit Price</th><th>Value</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td>
                        <div>
                          <p className="font-medium text-gray-800 dark:text-gray-100">{p.name}</p>
                          {p.location && <p className="text-xs text-gray-400">{p.location}</p>}
                        </div>
                      </td>
                      <td className="font-mono text-xs">{p.sku}</td>
                      <td><span className="badge badge-blue">{p.category_name}</span></td>
                      <td className="font-semibold">{fmtNum(p.quantity)} <span className="text-xs text-gray-400">{p.unit}</span></td>
                      <td>{fmt(p.unit_price)}</td>
                      <td className="font-medium">{fmt(p.inventory_value)}</td>
                      <td>
                        <span className={stockBadgeClass(p.stock_status)}>
                          {p.stock_status.replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-border text-gray-500">
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button onClick={() => del(p.id)} className="p-1.5 rounded-lg hover:bg-danger/10 text-danger">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination page={page} pages={totalPages} onPage={setPage} />
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editItem ? "Edit Product" : "Add Product"} size="lg">
        <form onSubmit={save} className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Product Name *</label>
            <input className="input" required value={form.name} onChange={F("name")} />
          </div>
          <div>
            <label className="label">SKU</label>
            <input className="input" placeholder="Auto-generated" value={form.sku} onChange={F("sku")} />
          </div>
          <div>
            <label className="label">Barcode</label>
            <input className="input" value={form.barcode} onChange={F("barcode")} />
          </div>
          <div>
            <label className="label">Category *</label>
            <select className="input" required value={form.category_id} onChange={F("category_id")}>
              <option value="">Select…</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Supplier</label>
            <select className="input" value={form.supplier_id} onChange={F("supplier_id")}>
              <option value="">None</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Unit Price</label>
            <input type="number" step="0.01" className="input" value={form.unit_price} onChange={F("unit_price")} />
          </div>
          <div>
            <label className="label">Cost Price</label>
            <input type="number" step="0.01" className="input" value={form.cost_price} onChange={F("cost_price")} />
          </div>
          <div>
            <label className="label">Quantity</label>
            <input type="number" className="input" value={form.quantity} onChange={F("quantity")} />
          </div>
          <div>
            <label className="label">Reorder Level</label>
            <input type="number" className="input" value={form.reorder_level} onChange={F("reorder_level")} />
          </div>
          <div>
            <label className="label">Unit</label>
            <input className="input" value={form.unit} onChange={F("unit")} />
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" placeholder="e.g. Shelf A-3" value={form.location} onChange={F("location")} />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={F("description")} />
          </div>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
