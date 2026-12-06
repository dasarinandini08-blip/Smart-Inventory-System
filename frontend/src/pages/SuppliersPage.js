import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination } from "../components/UI";
import toast from "react-hot-toast";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [page, setPage]           = useState(1);
  const [pages, setPages]         = useState(1);
  const [search, setSearch]       = useState("");
  const [modal, setModal]         = useState(false);
  const [editItem, setEditItem]   = useState(null);
  const [form, setForm]           = useState({ name:"",contact:"",email:"",phone:"",address:"",country:"",rating:5 });
  const [saving, setSaving]       = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const p = new URLSearchParams({ page, limit: 15 });
    if (search) p.set("search", search);
    api.get(`/suppliers?${p}`).then(({ data }) => {
      setSuppliers(data.suppliers); setPages(Math.ceil(data.total / 15));
    }).finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const openEdit   = (s) => { setEditItem(s); setForm(s); setModal(true); };
  const openCreate = () => { setEditItem(null); setForm({ name:"",contact:"",email:"",phone:"",address:"",country:"",rating:5 }); setModal(true); };
  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editItem) { await api.put(`/suppliers/${editItem.id}`, form); toast.success("Updated"); }
      else          { await api.post("/suppliers", form); toast.success("Supplier created"); }
      setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
    finally { setSaving(false); }
  };

  const stars = (n) => "★".repeat(n) + "☆".repeat(5-n);

  return (
    <div className="space-y-4">
      <PageHeader title="Suppliers" subtitle="Manage your suppliers"
        actions={
          <div className="flex gap-2">
            <input placeholder="Search…" className="input py-1.5" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} />
            <button onClick={openCreate} className="btn-primary"><PlusIcon className="w-4 h-4" /> Add Supplier</button>
          </div>
        }
      />
      <div className="card p-0">
        {loading ? <div className="flex justify-center py-16"><Spinner /></div> : (
          <>
            <div className="table-container">
              <table>
                <thead><tr><th>Name</th><th>Contact</th><th>Email</th><th>Phone</th><th>Country</th><th>Rating</th><th>Products</th><th></th></tr></thead>
                <tbody>
                  {suppliers.map(s => (
                    <tr key={s.id}>
                      <td className="font-medium">{s.name}</td>
                      <td>{s.contact}</td>
                      <td className="text-xs text-primary">{s.email}</td>
                      <td className="text-xs">{s.phone}</td>
                      <td>{s.country}</td>
                      <td className="text-warning text-sm">{stars(s.rating || 0)}</td>
                      <td className="text-center">{s.product_count}</td>
                      <td>
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-dark-border">
                          <PencilIcon className="w-4 h-4 text-gray-500" />
                        </button>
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

      <Modal open={modal} onClose={() => setModal(false)} title={editItem ? "Edit Supplier" : "Add Supplier"}>
        <form onSubmit={save} className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name *</label><input className="input" required value={form.name} onChange={F("name")} /></div>
          <div><label className="label">Contact</label><input className="input" value={form.contact} onChange={F("contact")} /></div>
          <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={F("email")} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={F("phone")} /></div>
          <div><label className="label">Country</label><input className="input" value={form.country} onChange={F("country")} /></div>
          <div className="col-span-2"><label className="label">Address</label><textarea className="input" rows={2} value={form.address} onChange={F("address")} /></div>
          <div>
            <label className="label">Rating (1-5)</label>
            <select className="input" value={form.rating} onChange={F("rating")}>
              {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} Star{n>1?"s":""}</option>)}
            </select>
          </div>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving?"Saving…":"Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
