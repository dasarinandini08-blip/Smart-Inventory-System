import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, XCircleIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination } from "../components/UI";
import { fmt, fmtDate } from "../utils/format";
import toast from "react-hot-toast";

const EMPTY_SALE = { customer_id: "", payment_method: "cash", notes: "", tax: "0", discount: "0", items: [] };
const EMPTY_ITEM = { product_id: "", quantity: 1, unit_price: "", discount: "0" };

export default function SalesPage() {
  const [sales,     setSales]    = useState([]);
  const [products,  setProducts] = useState([]);
  const [customers, setCustomers]= useState([]);
  const [loading,   setLoading]  = useState(true);
  const [page,      setPage]     = useState(1);
  const [pages,     setPages]    = useState(1);
  const [search,    setSearch]   = useState("");
  const [modal,     setModal]    = useState(false);
  const [form,      setForm]     = useState(EMPTY_SALE);
  const [saving,    setSaving]   = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (search) params.set("search", search);
    api.get(`/sales?${params}`).then(({ data }) => {
      setSales(data.sales); setPages(data.pages);
    }).finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/products?limit=200").then(({ data }) => setProducts(data.products || []));
    api.get("/customers?limit=200").then(({ data }) => setCustomers(data.customers || []));
  }, []);

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i, key, val) => setForm(f => ({
    ...f,
    items: f.items.map((it, idx) => {
      if (idx !== i) return it;
      const updated = { ...it, [key]: val };
      if (key === "product_id") {
        const p = products.find(x => String(x.id) === String(val));
        if (p) updated.unit_price = p.unit_price;
      }
      return updated;
    }),
  }));

  const subtotal = form.items.reduce((s, it) => {
    const qty   = parseFloat(it.quantity) || 0;
    const price = parseFloat(it.unit_price) || 0;
    const disc  = parseFloat(it.discount) || 0;
    return s + qty * price - disc;
  }, 0);
  const total = subtotal + parseFloat(form.tax || 0) - parseFloat(form.discount || 0);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.items.length) return toast.error("Add at least one item");
    setSaving(true);
    try {
      await api.post("/sales", { ...form, items: form.items });
      toast.success("Sale recorded!");
      setModal(false);
      setForm(EMPTY_SALE);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed");
    } finally { setSaving(false); }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this sale?")) return;
    await api.post(`/sales/${id}/cancel`);
    toast.success("Sale cancelled");
    load();
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Sales" subtitle="Record and track all sales transactions"
        actions={
          <div className="flex gap-2">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input placeholder="Search invoice…" className="input pl-9 py-1.5"
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <button onClick={() => { setForm(EMPTY_SALE); setModal(true); }} className="btn-primary">
              <PlusIcon className="w-4 h-4" /> New Sale
            </button>
          </div>
        }
      />

      <div className="card p-0">
        {loading ? <div className="flex justify-center py-16"><Spinner /></div> : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Invoice</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Date</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {sales.map(s => (
                    <tr key={s.id}>
                      <td className="font-mono text-xs font-semibold">{s.invoice_number}</td>
                      <td>{s.customer_name}</td>
                      <td>{s.items?.length || 0} item(s)</td>
                      <td className="font-semibold">{fmt(s.total_amount)}</td>
                      <td className="capitalize">{s.payment_method}</td>
                      <td>
                        <span className={{
                          completed: "badge-green", pending: "badge-yellow",
                          cancelled: "badge-red",   refunded: "badge-purple",
                        }[s.status] || "badge-blue"}>{s.status}</span>
                      </td>
                      <td className="text-xs">{fmtDate(s.created_at)}</td>
                      <td>
                        {s.status === "completed" && (
                          <button onClick={() => cancel(s.id)} className="p-1.5 rounded hover:bg-danger/10 text-danger" title="Cancel">
                            <XCircleIcon className="w-4 h-4" />
                          </button>
                        )}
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

      {/* New Sale Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="Record New Sale" size="xl">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Customer</label>
              <select className="input" value={form.customer_id} onChange={e => setForm(f => ({...f, customer_id: e.target.value}))}>
                <option value="">Walk-in customer</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={form.payment_method} onChange={e => setForm(f => ({...f, payment_method: e.target.value}))}>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="transfer">Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Items *</label>
              <button type="button" onClick={addItem} className="btn-outline py-1 text-xs">+ Add Item</button>
            </div>
            {form.items.length === 0 && <p className="text-sm text-gray-400 text-center py-3 border border-dashed rounded-lg">No items added</p>}
            {form.items.map((it, i) => (
              <div key={i} className="flex gap-2 mb-2 items-end">
                <div className="flex-1">
                  <select className="input text-sm py-1.5" value={it.product_id}
                    onChange={e => updateItem(i, "product_id", e.target.value)}>
                    <option value="">Select product…</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Stock: {p.quantity})</option>)}
                  </select>
                </div>
                <input type="number" min="1" className="input w-20 py-1.5 text-sm" placeholder="Qty"
                  value={it.quantity} onChange={e => updateItem(i, "quantity", e.target.value)} />
                <input type="number" step="0.01" className="input w-28 py-1.5 text-sm" placeholder="Price"
                  value={it.unit_price} onChange={e => updateItem(i, "unit_price", e.target.value)} />
                <button type="button" onClick={() => removeItem(i)} className="text-danger hover:text-danger/80 mb-0.5">
                  <XCircleIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">Tax ($)</label>
              <input type="number" step="0.01" className="input" value={form.tax} onChange={e => setForm(f => ({...f, tax: e.target.value}))} />
            </div>
            <div>
              <label className="label">Discount ($)</label>
              <input type="number" step="0.01" className="input" value={form.discount} onChange={e => setForm(f => ({...f, discount: e.target.value}))} />
            </div>
            <div className="flex flex-col justify-end">
              <div className="bg-gray-50 dark:bg-dark-bg rounded-lg p-3 text-sm">
                <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div className="flex justify-between font-bold text-gray-900 dark:text-white mt-1 pt-1 border-t border-gray-200 dark:border-dark-border">
                  <span>Total</span><span>{fmt(total)}</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Record Sale"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
