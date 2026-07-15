'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield, ShieldCheck, LayoutDashboard, Edit2, Trash2,
  X, Loader2, UserPlus, Lock, Save,
} from 'lucide-react';
import { W } from '@/lib/design-tokens';

function AdminManagementView({ currentUserId, subView = 'users' }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | admin-object
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [confirmDel, setConfirmDel] = useState(null);
  const [revoking, setRevoking] = useState(false);
  const [revokeConfirm, setRevokeConfirm] = useState(false);

  const [form, setForm] = useState({ email: '', name: '', password: '', admin_role: 'admin' });

  const fetchAdmins = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch('/api/crm/admins').then(r => r.json());
      setAdmins(d.admins || []);
    } catch { setAdmins([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAdmins(); }, [fetchAdmins]);

  const openCreate = () => {
    setForm({ email: '', name: '', password: '', admin_role: 'admin' });
    setErr('');
    setModal('create');
  };

  const openEdit = (admin) => {
    const role = admin.admin_role ?? 'super_admin';
    setForm({ email: admin.email, name: admin.name || '', password: '', admin_role: role });
    setErr('');
    setModal(admin);
  };

  const handleSave = async () => {
    setErr('');
    if (!form.email?.trim()) { setErr('Email requis'); return; }
    if (modal === 'create' && !form.password) { setErr('Mot de passe requis'); return; }
    setSaving(true);
    try {
      if (modal === 'create') {
        const r = await fetch('/api/crm/admins', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const j = await r.json();
        if (!r.ok) { setErr(j.error || 'Erreur'); return; }
        setAdmins(p => [...p, j.admin]);
      } else {
        const payload = { email: form.email, name: form.name, admin_role: form.admin_role };
        if (form.password) payload.password = form.password;
        const r = await fetch(`/api/crm/admins/${modal.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!r.ok) { setErr(j.error || 'Erreur'); return; }
        setAdmins(p => p.map(a => a.id === modal.id ? j.admin : a));
      }
      setModal(null);
    } catch { setErr('Erreur réseau'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (admin) => {
    try {
      const r = await fetch(`/api/crm/admins/${admin.id}`, { method: 'DELETE' });
      if (!r.ok) { const j = await r.json(); alert(j.error || 'Erreur'); return; }
      setAdmins(p => p.filter(a => a.id !== admin.id));
    } catch { alert('Erreur réseau'); }
    finally { setConfirmDel(null); }
  };

  const handleRevokeSessions = async () => {
    setRevoking(true);
    try {
      await fetch('/api/crm/revoke-sessions', { method: 'POST' });
    } catch { /* silent */ }
    finally { setRevoking(false); setRevokeConfirm(false); }
  };

  const ROLE_CFG = {
    super_admin:    { label: 'Super Admin',    color: '#92400E', bg: '#FEFCE8', icon: ShieldCheck },
    admin:          { label: 'Admin CRM',      color: W.blue,    bg: W.blueLt,  icon: Shield },
    dashboard_only: { label: 'Admin Dashboard',color: W.purple,  bg: W.purpleLt,icon: LayoutDashboard },
  };

  return (
    <div className="h-full flex flex-col overflow-hidden p-6 gap-4">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-[17px] font-bold" style={{ color: W.text }}>
            {subView === 'sessions' ? 'Gestion des sessions' : 'Gestion des admins'}
          </h2>
          <p className="text-[12px] mt-0.5" style={{ color: W.muted }}>
            {subView === 'sessions' ? 'Invalider les sessions actives de tous les admins' : 'Ajoutez, modifiez ou supprimez les comptes admin'}
          </p>
        </div>
        {subView === 'users' && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:opacity-90"
              style={{ background: W.dark, color: '#fff' }}>
              <UserPlus size={15} /> Nouvel admin
            </button>
          </div>
        )}
      </div>

      {/* Sessions management view */}
      {subView === 'sessions' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6">
          <div className="bg-[#FFFFFF] rounded-2xl p-8 w-full max-w-md text-center" style={{ border: `1px solid ${W.border}`, boxShadow: W.shadow }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: '#FEF2F2' }}>
              <Lock size={28} style={{ color: W.red }} />
            </div>
            <h3 className="text-base font-bold mb-2" style={{ color: W.text }}>Révoquer toutes les sessions</h3>
            <p className="text-sm mb-6" style={{ color: W.muted }}>
              Tous les administrateurs actuellement connectés seront déconnectés immédiatement. Chacun devra se reconnecter.
            </p>
            <button type="button" onClick={() => setRevokeConfirm(true)}
              className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-sm font-bold transition-all hover:opacity-90"
              style={{ background: W.red, color: '#fff' }}>
              <Lock size={15} /> Déconnecter tous les admins
            </button>
            <p className="text-[11px] mt-4" style={{ color: W.mutedLt }}>
              Cette action ne supprime aucun compte. Les admins pourront se reconnecter normalement.
            </p>
          </div>
        </div>
      )}

      {/* Admin list */}
      {subView === 'users' && <div className="flex-1 overflow-y-auto space-y-3" style={{ scrollbarWidth: 'none' }}>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin" style={{ color: W.muted }} /></div>
        ) : (admins || []).filter(Boolean).map(admin => {
          const roleCfg = ROLE_CFG[admin.admin_role] || ROLE_CFG.admin;
          const RoleIcon = roleCfg.icon;
          const adInit = admin.name
            ? admin.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
            : admin.email[0].toUpperCase();
          const isSelf = String(admin.id) === String(currentUserId);
          return (
            <div key={admin.id} className="flex items-center gap-4 p-4 rounded-xl bg-[#FFFFFF] border"
              style={{ borderColor: W.border, boxShadow: W.shadow }}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#2563EB)', color: '#fff' }}>
                {adInit}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-semibold truncate" style={{ color: W.text }}>
                    {admin.name || 'Sans nom'}
                  </p>
                  {isSelf && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md" style={{ background: '#EFF6FF', color: W.blue }}>Vous</span>
                  )}
                </div>
                <p className="text-[12px] truncate" style={{ color: W.muted }}>{admin.email}</p>
              </div>
              <span className="flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                style={{ background: roleCfg.bg, color: roleCfg.color }}>
                <RoleIcon size={11} /> {roleCfg.label}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => openEdit(admin)}
                  className="p-2 rounded-lg hover:bg-[#F5F5F5] transition-colors" title="Modifier"
                  style={{ color: W.textSoft }}>
                  <Edit2 size={14} />
                </button>
                <button type="button" onClick={() => setConfirmDel(admin)}
                  disabled={isSelf}
                  className="p-2 rounded-lg hover:bg-[#FEF2F2] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  title={isSelf ? 'Impossible de supprimer votre propre compte' : 'Supprimer'}
                  style={{ color: W.red }}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>}

      {/* Create / Edit modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setModal(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: W.border }}>
              <div className="flex items-center gap-2">
                <Shield size={16} style={{ color: W.blue }} />
                <h3 className="text-sm font-bold" style={{ color: W.text }}>
                  {modal === 'create' ? 'Nouvel admin' : "Modifier l'admin"}
                </h3>
              </div>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg hover:bg-[#F5F5F5]">
                <X size={16} style={{ color: W.muted }} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Nom complet</label>
                <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Ex: Sophie Martin"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                  style={{ borderColor: W.border, color: W.text }} />
              </div>
              {/* Email */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Adresse email <span style={{ color: W.red }}>*</span></label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="admin@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                  style={{ borderColor: W.border, color: W.text }} />
              </div>
              {/* Password */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>
                  Mot de passe {modal !== 'create' && <span style={{ color: W.mutedLt }}>(laisser vide pour ne pas changer)</span>}
                  {modal === 'create' && <span style={{ color: W.red }}>*</span>}
                </label>
                <div className="relative">
                  <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: W.mutedLt }} />
                  <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    placeholder={modal === 'create' ? 'Min. 6 caractères' : '••••••••'}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border text-sm outline-none transition-colors focus:border-[#60A5FA]"
                    style={{ borderColor: W.border, color: W.text }} />
                </div>
              </div>
              {/* Role */}
              <div>
                <label className="block text-[12px] font-semibold mb-1.5" style={{ color: W.textSoft }}>Rôle</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'admin',          label: 'Admin CRM',      desc: 'CRM uniquement' },
                    { value: 'dashboard_only', label: 'Admin Tableau',  desc: 'Dashboard uniquement' },
                    { value: 'super_admin',    label: 'Super Admin',    desc: 'Accès total' },
                  ].map(opt => (
                    <button key={opt.value} type="button"
                      onClick={() => setForm(p => ({ ...p, admin_role: opt.value }))}
                      className="px-2 py-2.5 rounded-xl border-2 text-left transition-all"
                      style={form.admin_role === opt.value
                        ? { borderColor: W.dark, background: '#FAFAFA' }
                        : { borderColor: W.border }}>
                      <p className="text-[11px] font-bold" style={{ color: W.text }}>{opt.label}</p>
                      <p className="text-[10px] leading-tight mt-0.5" style={{ color: W.muted }}>{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {err && <p className="text-[12px] font-medium px-3 py-2 rounded-lg" style={{ background: '#FEF2F2', color: W.red }}>{err}</p>}
            </div>

            <div className="flex items-center gap-2 px-6 py-4 border-t" style={{ borderColor: W.border }}>
              <button type="button" onClick={() => setModal(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors hover:bg-[#FAFAFA]"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={handleSave} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
                style={{ background: W.dark, color: '#fff' }}>
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {modal === 'create' ? 'Créer' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke all sessions confirmation */}
      {revokeConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setRevokeConfirm(false)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#FEF2F2' }}>
              <Lock size={22} style={{ color: W.red }} />
            </div>
            <h3 className="text-sm font-bold mb-1" style={{ color: W.text }}>Déconnecter tous les admins ?</h3>
            <p className="text-[12px] mb-4" style={{ color: W.muted }}>
              Toutes les sessions actives seront invalidées dans les 30 secondes. Chaque admin devra se reconnecter.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRevokeConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={handleRevokeSessions} disabled={revoking}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: W.red, color: '#fff' }}>
                {revoking ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setConfirmDel(null)} />
          <div className="relative bg-[#FFFFFF] rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 text-center"
            style={{ border: `1px solid ${W.border}` }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#FEF2F2' }}>
              <Trash2 size={22} style={{ color: W.red }} />
            </div>
            <h3 className="text-sm font-bold mb-1" style={{ color: W.text }}>Supprimer cet admin ?</h3>
            <p className="text-[12px] mb-4" style={{ color: W.muted }}>
              <strong>{confirmDel.name || confirmDel.email}</strong> perdra tout accès au CRM.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmDel(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border text-sm font-medium"
                style={{ borderColor: W.border, color: W.textSoft }}>
                Annuler
              </button>
              <button type="button" onClick={() => handleDelete(confirmDel)}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold"
                style={{ background: W.red, color: '#fff' }}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { AdminManagementView };
export default AdminManagementView;
