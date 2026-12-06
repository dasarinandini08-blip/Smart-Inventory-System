import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination } from "../components/UI";
import { fmt, fmtDate } from "../utils/format";
import toast from "react-hot-toast";

const EMPTY = { supplier_id: "", notes: "", items: [] };
const EMPTY_ITEM = { product_id: "", quantity: 1, unit_cost: "" };

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products,  setProducts]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [page,      setPage]      = useState(1);
  const [pages,     setPages]     = useState(1);
  const [modal,     setModal]     = useState(false);
  const [form,      setForm]      = useState(EMPTY);
  const [saving,    setSaving]    = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/purchases?page=${page}&limit=15`).then(({ data }) => {
      setPurchases(data.purchases); setPages(data.pages);
    }).finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/suppliers?limit=100").then(({ data }) => setSuppliers(data.suppliers || []));
    api.get("/products?limit=200").then(({ data }) => setProducts(data.products || []));
  }, []);

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i, key, val) => setForm(f => ({
    ...f, items: f.items.map((it, idx) => idx === i ? { ...it, [key]: val } : it),
  }));

  const total = form.items.reduce((s, it) => s + (parseFloat(it.unit_cost)||0) * (parseFloat(it.quantity)||0), 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.supplier_id) return toast.error("Select a supplier");
    if (!form.items.length) return toast.error("Add at least one item");
    setSaving(true);
    try {
      await api.post("/purchases", form);
      toast.success("Purchase order created");
      setModal(false); setForm(EMPTY); load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed");
    } finally { setSaving(false); }
  };

  const receive = async (id) => {
    if (!window.confirm("Mark as received and update stock?")) return;
    try {
      await api.post(`/purchases/${id}/receive`);
      toast.success("Stock updated!");
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed");
    }
  };

  const cancelPO = async (id) => {
    if (!window.confirm("Cancel this PO?")) return;
    await api.post(`/purchases/${id}/cancel`);
    toast.success("PO cancelled"); load();
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" subtitle="Manage supplier purchase orders"
        actions={
          <button onClick={() => { setForm(EMPTY); setModal(true); }} className="btn-primary">
            <PlusIcon className="w-4 h-4" /> New PO
          </button>
        }
      />

      <div className="card p-0">
        {loading ? <div className="flex justify-center py-16"><Spinner /></div> : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>PO #</th><th>Supplier</th><th>Items</th><th>Total</th><th>Status</th><th>Created</th><th>Received</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {purchases.map(p => (
                    <tr key={p.id}>
                      <td className="font-mono text-xs font-semibold">{p.po_number}</td>
                      <td>{p.supplier_name}</td>
                      <td>{p.items?.length || 0}</td>
                      <td className="font-semibold">{fmt(p.total_amount)}</td>
                      <td><span className={{ pending: "badge-yellow", received: "badge-green", cancelled: "badge-red" }[p.status]}>{p.status}</span></td>
                      <td className="text-xs">{fmtDate(p.created_at)}</td>
                      <td className="text-xs">{p.received_at ? fmtDate(p.received_at) : "—"}</td>
                      <td>
                        <div className="flex gap-1">
                          {p.status === "pending" && (<>
                            <button onClick={() => receive(p.id)} className="p-1.5 rounded hover:bg-success/10 text-success" title="Receive">
                              <CheckCircleIcon className="w-4 h-4" />
                            </button>
                            <button onClick={() => cancelPO(p.id)} className="p-1.5 rounded hover:bg-danger/10 text-danger" title="Cancel">
                              <XCircleIcon className="w-4 h-4" />
                            </button>
                          </>)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3"><Pagination page={page} pages={pages} onPage={setPage} /></div>
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Create Purchase Order" size="lg">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Supplier *</label>
            <select className="input" required value={form.supplier_id}
              onChange={e => setForm(f => ({...f, supplier_id: e.target.value}))}>
              <option value="">Select supplier…</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <label className="label mb-0">Items *</label>
              <button type="button" onClick={addItem} className="btn-outline py-1 text-xs">+ Add Item</button>
            </div>
            {form.items.length === 0 && <p className="text-sm text-gray-400 text-center py-3 border border-dashed rounded-lg">No items</p>}
            {form.items.map((it, i) => (
              <div key={i} className="flex gap-2 mb-2 items-end">
                <div className="flex-1">
                  <select className="input text-sm py-1.5" value={it.product_id}
                    onChange={e => updateItem(i, "product_id", e.target.value)}>
                    <option value="">Select product…</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <input type="number" min="1" className="input w-20 py-1.5 text-sm" placeholder="Qty"
                  value={it.quantity} onChange={e => updateItem(i, "quantity", e.target.value)} />
                <input type="number" step="0.01" className="input w-28 py-1.5 text-sm" placeholder="Unit Cost"
                  value={it.unit_cost} onChange={e => updateItem(i, "unit_cost", e.target.value)} />
                <button type="button" onClick={() => removeItem(i)} className="text-danger mb-0.5">
                  <XCircleIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center">
            <div>
              <label className="label">Notes</label>
              <input className="input w-64" value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">Total</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{fmt(total)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Create PO"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
