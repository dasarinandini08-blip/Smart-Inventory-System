import React, { useEffect, useState } from "react";
import { PlusIcon, PencilIcon } from "@heroicons/react/24/outline";
import api from "../utils/api";
import { Modal, Spinner, PageHeader } from "../components/UI";
import toast from "react-hot-toast";

export default function CategoriesPage() {
  const [cats,    setCats]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [edit,    setEdit]    = useState(null);
  const [form,    setForm]    = useState({ name: "", description: "", color: "#3b82d4" });
  const [saving,  setSaving]  = useState(false);

  const load = () => {
    setLoading(true);
    api.get("/categories").then(({ data }) => setCats(data.categories || [])).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEdit(null); setForm({ name:"", description:"", color:"#3b82d4" }); setModal(true); };
  const openEdit   = (c) => { setEdit(c); setForm(c); setModal(true); };
  const F = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (edit) { await api.put(`/categories/${edit.id}`, form); toast.success("Updated"); }
      else      { await api.post("/categories", form); toast.success("Category created"); }
      setModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
    finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!window.confirm("Delete category?")) return;
    try { await api.delete(`/categories/${id}`); toast.success("Deleted"); load(); }
    catch (err) { toast.error(err.response?.data?.error || "Cannot delete – has products"); }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" subtitle="Organise products into categories"
        actions={<button onClick={openCreate} className="btn-primary"><PlusIcon className="w-4 h-4" /> Add Category</button>}
      />
      {loading ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {cats.map(c => (
            <div key={c.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: c.color }}>
                  {c.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white truncate">{c.name}</p>
                  <p className="text-xs text-gray-400">{c.product_count} products</p>
                </div>
              </div>
              {c.description && <p className="text-xs text-gray-400 mb-3">{c.description}</p>}
              <div className="flex gap-2">
                <button onClick={() => openEdit(c)} className="btn-outline py-1 text-xs flex-1">Edit</button>
                <button onClick={() => del(c.id)} className="btn-outline py-1 text-xs text-danger border-danger/30 hover:bg-danger/5">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={edit ? "Edit Category" : "Add Category"}>
        <form onSubmit={save} className="space-y-4">
          <div><label className="label">Name *</label><input className="input" required value={form.name} onChange={F("name")} /></div>
          <div><label className="label">Description</label><textarea className="input" rows={2} value={form.description} onChange={F("description")} /></div>
          <div>
            <label className="label">Color</label>
            <div className="flex gap-3 items-center">
              <input type="color" className="w-12 h-10 rounded-lg cursor-pointer border border-gray-200" value={form.color} onChange={F("color")} />
              <input className="input flex-1" value={form.color} onChange={F("color")} placeholder="#3b82d4" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-outline" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving?"Saving…":"Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
