import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, ArrowDownIcon, ArrowUpIcon, AdjustmentsHorizontalIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination } from "../components/UI";
import { fmtDate } from "../utils/format";
import toast from "react-hot-toast";

export default function InventoryPage() {
  const [txns,     setTxns]     = useState([]);
  const [products, setProducts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [page,     setPage]     = useState(1);
  const [pages,    setPages]    = useState(1);
  const [modal,    setModal]    = useState(null); // "stock_in"|"stock_out"|"adjust"
  const [form,     setForm]     = useState({ product_id: "", quantity: "", notes: "", reference: "" });
  const [saving,   setSaving]   = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/inventory/transactions?page=${page}&limit=20`)
      .then(({ data }) => { setTxns(data.transactions); setPages(data.pages); })
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/products?limit=200").then(({ data }) => setProducts(data.products || []));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const url = modal === "stock_in" ? "/inventory/stock-in"
              : modal === "stock_out" ? "/inventory/stock-out"
              : "/inventory/adjust";
    try {
      await api.post(url, form);
      toast.success("Inventory updated");
      setModal(null);
      setForm({ product_id: "", quantity: "", notes: "", reference: "" });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed");
    } finally { setSaving(false); }
  };

  const typeColor = { stock_in: "badge-green", stock_out: "badge-red", adjustment: "badge-blue", return: "badge-purple" };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory Transactions"
        subtitle="Track all stock movements"
        actions={
          <div className="flex gap-2">
            <button onClick={() => setModal("stock_in")} className="btn-success">
              <ArrowDownIcon className="w-4 h-4" /> Stock In
            </button>
            <button onClick={() => setModal("stock_out")} className="btn-danger">
              <ArrowUpIcon className="w-4 h-4" /> Stock Out
            </button>
            <button onClick={() => setModal("adjust")} className="btn-outline">
              <AdjustmentsHorizontalIcon className="w-4 h-4" /> Adjust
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
                  <tr>
                    <th>Product</th><th>Type</th><th>Qty</th>
                    <th>Reference</th><th>Notes</th><th>By</th><th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {txns.map(t => (
                    <tr key={t.id}>
                      <td className="font-medium">{t.product_name}</td>
                      <td><span className={typeColor[t.type] || "badge-blue"}>{t.type.replace("_"," ")}</span></td>
                      <td className="font-semibold">{t.quantity}</td>
                      <td className="text-xs text-gray-400">{t.reference || "—"}</td>
                      <td className="text-xs text-gray-400 max-w-[200px] truncate">{t.notes || "—"}</td>
                      <td className="text-xs">{t.user_name}</td>
                      <td className="text-xs">{fmtDate(t.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3"><Pagination page={page} pages={pages} onPage={setPage} /></div>
          </>
        )}
      </div>

      <Modal open={!!modal} onClose={() => setModal(null)} title={
        modal === "stock_in" ? "Record Stock In" :
        modal === "stock_out" ? "Record Stock Out" : "Adjust Stock"
      }>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Product *</label>
            <select className="input" required value={form.product_id}
              onChange={e => setForm(f => ({ ...f, product_id: e.target.value }))}>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} (Qty: {p.quantity})</option>)}
            </select>
          </div>
          <div>
            <label className="label">{modal === "adjust" ? "New Quantity" : "Quantity"} *</label>
            <input type="number" className="input" required min="0"
              value={form.quantity}
              onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
          </div>
          <div>
            <label className="label">Reference</label>
            <input className="input" placeholder="PO number, invoice…"
              value={form.reference}
              onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows={2}
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(null)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
