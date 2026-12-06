import React, { useEffect, useState, useCallback } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader, Pagination } from "../components/UI";
import { fmt, fmtDate } from "../utils/format";
import toast from "react-hot-toast";

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [page,      setPage]      = useState(1);
  const [pages,     setPages]     = useState(1);
  const [search,    setSearch]    = useState("");
  const [modal,     setModal]     = useState(false);
  const [editItem,  setEditItem]  = useState(null);
  const [form,      setForm]      = useState({ name:"",email:"",phone:"",address:"",country:"" });
  const [saving,    setSaving]    = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const p = new URLSearchParams({ page, limit: 15 });
    if (search) p.set("search", search);
    api.get(`/customers?${p}`).then(({ data }) => {
      setCustomers(data.customers); setPages(Math.ceil(data.total / 15));
    }).finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const openCreate = () => { setEditItem(null); setForm({ name:"",email:"",phone:"",address:"",country:"" }); setModal(true); };
  const openEdit   = (c) => { setEditItem(c); setForm(c); setModal(true); };

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editItem) { await api.put(`/customers/${editItem.id}`, form); toast.success("Updated"); }
      else          { await api.post("/customers", form); toast.success("Customer added"); }
      setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Customers" subtitle="Manage customer records"
        actions={
          <div className="flex gap-2">
            <input placeholder="Search…" className="input py-1.5" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} />
            <button onClick={openCreate} className="btn-primary"><PlusIcon className="w-4 h-4" /> Add Customer</button>
          </div>
        }
      />
      <div className="card p-0">
        {loading ? <div className="flex justify-center py-16"><Spinner /></div> : (
          <>
            <div className="table-container">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Country</th><th>Total Spent</th><th>Added</th><th></th></tr></thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id}>
                      <td className="font-medium">{c.name}</td>
                      <td className="text-xs text-primary">{c.email}</td>
                      <td className="text-xs">{c.phone}</td>
                      <td>{c.country}</td>
                      <td className="font-semibold">{fmt(c.total_spent)}</td>
                      <td className="text-xs">{fmtDate(c.created_at)}</td>
                      <td><button onClick={() => openEdit(c)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-dark-border"><PencilIcon className="w-4 h-4 text-gray-500" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3"><Pagination page={page} pages={pages} onPage={setPage} /></div>
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editItem ? "Edit Customer" : "Add Customer"}>
        <form onSubmit={save} className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name *</label><input className="input" required value={form.name} onChange={F("name")} /></div>
          <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={F("email")} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={F("phone")} /></div>
          <div><label className="label">Country</label><input className="input" value={form.country} onChange={F("country")} /></div>
          <div className="col-span-2"><label className="label">Address</label><textarea className="input" rows={2} value={form.address} onChange={F("address")} /></div>
          <div className="col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving?"Saving…":"Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
