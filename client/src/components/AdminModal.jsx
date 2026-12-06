import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Upload,
  Crown,
  Users,
  Check,
  Trash2,
  LogOut,
  FileText,
  KeyRound,
} from 'lucide-react';

export default function AdminModal({ isOpen, onClose, onRoutineUpdated }) {
  const [token, setToken] = useState(() => localStorage.getItem('cse_admin_token') || '');
  const [adminUser, setAdminUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('upload');

  // Upload Routine state
  const [pdfFile, setPdfFile] = useState(null);
  const [version, setVersion] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState('');
  const [uploadErr, setUploadErr] = useState('');

  // CR requests state
  const [crRequests, setCrRequests] = useState([]);
  const [activeCrs, setActiveCrs] = useState([]);

  // Teacher requests & directory state
  const [teacherRequests, setTeacherRequests] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [editingTeacher, setEditingTeacher] = useState(null);

  // Password change
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [closing, setClosing] = useState(false);

  // DIU Faculty Directory Sync state
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [syncMsg, setSyncMsg] = useState('');
  const [directoryList, setDirectoryList] = useState([]);
  const [dirSearch, setDirSearch] = useState('');
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (isOpen) setClosing(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !token) return;
    fetch('/api/admin/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error('Expired');
        return r.json();
      })
      .then((json) => {
        setAdminUser(json.admin);
        loadAdminData(token);
      })
      .catch(() => {
        localStorage.removeItem('cse_admin_token');
        setToken('');
        setAdminUser(null);
      });
  }, [isOpen, token]);

  const loadAdminData = async (tok) => {
    const headers = { Authorization: `Bearer ${tok}` };
    const [crRes, trRes, tRes] = await Promise.all([
      fetch('/api/admin/cr-requests', { headers }).then((r) => r.json()),
      fetch('/api/admin/teacher-requests', { headers }).then((r) => r.json()),
      fetch('/api/admin/teachers', { headers }).then((r) => r.json()),
    ]);
    setCrRequests(crRes.requests || []);
    setActiveCrs(crRes.activeCrs || []);
    setTeacherRequests(trRes.requests || []);
    setTeachers(tRes.teachers || []);
  };

  if (!isOpen) return null;

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 200);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Login failed');
      localStorage.setItem('cse_admin_token', json.token);
      setToken(json.token);
      setAdminUser(json.admin);
      setLoginForm({ username: '', password: '' });
    } catch (err) {
      setLoginError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cse_admin_token');
    setToken('');
    setAdminUser(null);
  };

  const handleUploadPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile) return;
    setUploading(true);
    setUploadMsg('');
    setUploadErr('');
    try {
      const fd = new FormData();
      fd.append('routinePdf', pdfFile);
      if (version.trim()) fd.append('version', version.trim());
      if (effectiveFrom.trim()) fd.append('effective_from', effectiveFrom.trim());

      const res = await fetch('/api/admin/upload-routine', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setUploadMsg(`${json.message} (${json.totalEntries} classes parsed for V${json.version})`);
      setPdfFile(null);
      if (onRoutineUpdated) onRoutineUpdated();
    } catch (err) {
      setUploadErr(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCrAction = async (id, action) => {
    await fetch(`/api/admin/cr-requests/${id}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAdminData(token);
    if (onRoutineUpdated) onRoutineUpdated();
  };

  const handleDeleteCr = async (id) => {
    await fetch(`/api/admin/crs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAdminData(token);
    if (onRoutineUpdated) onRoutineUpdated();
  };

  const handleTeacherReqAction = async (id, action) => {
    await fetch(`/api/admin/teacher-requests/${id}/${action}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAdminData(token);
    if (onRoutineUpdated) onRoutineUpdated();
  };

  const handlePickAmbiguous = async (initial, cand) => {
    setResolving(true);
    setSyncMsg('');
    try {
      const res = await fetch('/api/admin/faculty-sync/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          initial,
          profile_url: cand.profile_url,
          full_name: cand.full_name,
          designation: cand.designation,
          photo_url: cand.photo_url,
          save: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to resolve');
      setSyncMsg(`Saved ${initial} → ${json.resolved.full_name}`);
      setSyncResult((prev) =>
        prev ? { ...prev, ambiguous: prev.ambiguous.filter((a) => a.initial !== initial) } : null
      );
      loadAdminData(token);
      if (onRoutineUpdated) onRoutineUpdated();
    } catch (err) {
      setSyncMsg(err.message);
    } finally {
      setResolving(false);
    }
  };

  const openEditTeacher = async (t) => {
    setEditingTeacher({ ...t });
    setDirSearch('');
    if (directoryList.length === 0) {
      try {
        const res = await fetch('/api/admin/faculty-sync/directory', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (res.ok && json.directory) setDirectoryList(json.directory);
      } catch {
        // Ignore directory preload error
      }
    }
  };

  const handleFillFromDirectory = async (cand) => {
    if (!editingTeacher) return;
    setResolving(true);
    try {
      const res = await fetch('/api/admin/faculty-sync/resolve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          initial: editingTeacher.initial,
          profile_url: cand.profile_url,
          full_name: cand.full_name,
          designation: cand.designation,
          photo_url: cand.photo_url,
          save: false,
        }),
      });
      const json = await res.json();
      if (res.ok && json.resolved) {
        setEditingTeacher((prev) => ({
          ...prev,
          full_name: json.resolved.full_name || prev.full_name,
          designation: json.resolved.designation || prev.designation,
          email: json.resolved.email || prev.email,
          phone: json.resolved.phone || prev.phone,
          photo_url: json.resolved.photo_url || prev.photo_url,
        }));
        setDirSearch('');
      }
    } finally {
      setResolving(false);
    }
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    if (!editingTeacher) return;
    await fetch(`/api/admin/teachers/${encodeURIComponent(editingTeacher.initial)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(editingTeacher),
    });
    setEditingTeacher(null);
    loadAdminData(token);
    if (onRoutineUpdated) onRoutineUpdated();
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(pwForm),
    });
    const json = await res.json();
    setPwMsg(json.message || json.error);
    if (res.ok) setPwForm({ currentPassword: '', newPassword: '' });
  };

  const handleScanFacultyDirectory = async () => {
    setSyncLoading(true);
    setSyncMsg('');
    try {
      const res = await fetch('/api/admin/faculty-sync/preview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Scan failed');
      setSyncResult(json);
    } catch (err) {
      setSyncMsg(err.message);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleApproveSyncItems = async (itemsToApply) => {
    if (!itemsToApply || itemsToApply.length === 0) return;
    setSyncLoading(true);
    setSyncMsg('');
    try {
      const payload = itemsToApply.map((m) => ({
        initial: m.initial,
        full_name: m.candidate.full_name,
        designation: m.candidate.designation,
        email: m.candidate.email,
        phone: m.candidate.phone,
        photo_url: m.candidate.photo_url,
      }));
      const res = await fetch('/api/admin/faculty-sync/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Apply failed');
      setSyncMsg(json.message);
      const approvedSet = new Set(itemsToApply.map((i) => i.initial));
      setSyncResult((prev) =>
        prev ? { ...prev, oneToOne: prev.oneToOne.filter((m) => !approvedSet.has(m.initial)) } : null
      );
      loadAdminData(token);
      if (onRoutineUpdated) onRoutineUpdated();
    } catch (err) {
      setSyncMsg(err.message);
    } finally {
      setSyncLoading(false);
    }
  };

  const pendingCrCount = crRequests.filter((r) => r.status === 'pending').length;
  const pendingTeacherCount = teacherRequests.filter((r) => r.status === 'pending').length;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm ${
        closing ? 'animate-fadeOut' : 'animate-fadeIn'
      }`}
    >
      <div
        className={`relative w-full max-w-2xl bg-[#0c151d] border border-emerald-500/25 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col ${
          closing ? 'animate-modalFadeOut' : 'animate-modalFadeIn'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0f1d28] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Developer / Admin Portal</h2>
              <p className="text-xs text-slate-400">
                {adminUser ? `Signed in as ${adminUser.username}` : 'Restricted to CSE Routine Admin'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {adminUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {!adminUser ? (
            <form onSubmit={handleLogin} className="max-w-sm mx-auto space-y-4 py-4">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 leading-relaxed">
                Sign in with your developer/admin credentials to upload the master routine PDF, approve CRs, and manage faculty profiles.
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Admin Username</label>
                <input
                  type="text"
                  required
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder="admin"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none"
                />
              </div>
              {loginError && <p className="text-xs text-rose-400">{loginError}</p>}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                Sign In to Admin Panel
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-2 bg-[#081017] p-1.5 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setTab('upload')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    tab === 'upload' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Routine</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('crs')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    tab === 'crs' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>CR Approvals</span>
                  {pendingCrCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold">
                      {pendingCrCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('teachers')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    tab === 'teachers' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Teachers</span>
                  {pendingTeacherCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-bold">
                      {pendingTeacherCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('security')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    tab === 'security' ? 'bg-slate-700 text-slate-100' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Security</span>
                </button>
              </div>

              {/* TAB 1: UPLOAD ROUTINE */}
              {tab === 'upload' && (
                <form onSubmit={handleUploadPdf} className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#101c26] border border-slate-800 space-y-3">
                    <div className="text-sm font-semibold text-slate-200">
                      Upload Master CSE Routine PDF
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Upload the messy department-wide PDF (like <span className="font-mono-code text-emerald-300">main-class-routine.pdf</span>). The backend will automatically parse all rooms, time slots, batches, sections, and teacher initials.
                    </p>
                    <label className="flex flex-col items-center justify-center border-2 border-dashed border-emerald-500/30 hover:border-emerald-400/60 rounded-2xl p-6 cursor-pointer bg-[#081017] transition">
                      <FileText className="w-8 h-8 text-emerald-400 mb-2" />
                      <span className="text-xs font-semibold text-slate-200">
                        {pdfFile ? pdfFile.name : 'Click to choose Master Routine PDF'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf"
                        className="hidden"
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        placeholder="Version override (e.g. 5.2)"
                        className="bg-[#081017] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-emerald-400"
                      />
                      <input
                        type="text"
                        value={effectiveFrom}
                        onChange={(e) => setEffectiveFrom(e.target.value)}
                        placeholder="Effective From (optional)"
                        className="bg-[#081017] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  {uploadErr && <p className="text-xs text-rose-400">{uploadErr}</p>}
                  {uploadMsg && (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
                      {uploadMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!pdfFile || uploading}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition cursor-pointer"
                  >
                    {uploading ? 'Parsing & Updating Backend...' : 'Parse & Publish Master Routine'}
                  </button>
                </form>
              )}

              {/* TAB 2: CR APPROVALS */}
              {tab === 'crs' && (
                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      CR Requests ({crRequests.length})
                    </h3>
                    {crRequests.length === 0 ? (
                      <p className="text-xs text-slate-500">No CR requests yet.</p>
                    ) : (
                      crRequests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-100">{req.name}</span>
                              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono-code text-[11px] font-bold">
                                {req.batch_section}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  req.status === 'pending'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : req.status === 'approved'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {req.status}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 font-mono-code">
                              ID: {req.student_id} {req.email ? `• ${req.email}` : ''}
                            </div>
                          </div>

                          {req.status === 'pending' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCrAction(req.id, 'approve')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCrAction(req.id, 'reject')}
                                className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-xs cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {activeCrs.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t border-slate-800">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                        Approved Active CRs ({activeCrs.length})
                      </h3>
                      {activeCrs.map((c) => (
                        <div
                          key={c.id}
                          className="bg-[#101c26] border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-100">{c.name}</span>{' '}
                            <span className="font-mono-code text-emerald-300">({c.batch_section})</span>
                            <div className="text-slate-400 font-mono-code mt-0.5">{c.student_id}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteCr(c.id)}
                            className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            title="Remove CR"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: TEACHERS */}
              {tab === 'teachers' && (
                <div className="space-y-5">
                  {/* DIU Faculty Directory Strict 1-to-1 Sync */}
                  <div className="bg-[#101c26] border border-emerald-500/25 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                          DIU Faculty Directory Sync (Strict 1-to-1)
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Scans faculty.daffodilvarsity.edu.bd and suggests only unambiguous 1-to-1 matches for your approval.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleScanFacultyDirectory}
                        disabled={syncLoading}
                        className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer transition"
                      >
                        {syncLoading ? 'Scanning...' : 'Scan DIU Directory'}
                      </button>
                    </div>

                    {syncMsg && <p className="text-xs text-emerald-300">{syncMsg}</p>}

                    {syncResult && (
                      <div className="space-y-3 pt-2 border-t border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-300">
                            Found <strong className="text-emerald-300">{syncResult.oneToOne.length}</strong> new 1-to-1 matches
                            <span className="text-slate-500">
                              {' '}({syncResult.ambiguous.length} ambiguous &amp; {syncResult.unmatched.length} unmatched safely skipped)
                            </span>
                          </span>
                          {syncResult.oneToOne.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleApproveSyncItems(syncResult.oneToOne)}
                              disabled={syncLoading}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                              Approve All ({syncResult.oneToOne.length})
                            </button>
                          )}
                        </div>

                        {syncResult.oneToOne.length > 0 && (
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {syncResult.oneToOne.map((m) => (
                              <div
                                key={m.initial}
                                className="bg-[#081017] border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {m.candidate.photo_url ? (
                                    <img
                                      src={m.candidate.photo_url}
                                      alt={m.initial}
                                      className="w-9 h-9 rounded-full object-cover border border-emerald-500/40 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-[11px] font-mono-code font-bold text-emerald-300 shrink-0">
                                      {m.initial}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono-code font-bold text-xs text-emerald-300">
                                        {m.initial}
                                      </span>
                                      <span className="text-xs font-semibold text-slate-100 truncate">
                                        {m.candidate.full_name}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      {[m.candidate.designation, m.candidate.email, m.candidate.phone]
                                        .filter(Boolean)
                                        .join(' • ')}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleApproveSyncItems([m])}
                                  disabled={syncLoading}
                                  className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-[11px] cursor-pointer"
                                >
                                  Approve
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {syncResult.ambiguous && syncResult.ambiguous.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-800/80">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                              Ambiguous Initials — Pick Manually ({syncResult.ambiguous.length})
                            </div>
                            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                              {syncResult.ambiguous.map((amb) => (
                                <div
                                  key={amb.initial}
                                  className="bg-[#081017] border border-amber-500/20 rounded-xl p-2.5 space-y-2"
                                >
                                  <div className="font-mono-code font-bold text-xs text-amber-300">
                                    {amb.initial} <span className="text-slate-500 font-normal">({amb.candidates.length} matches)</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {amb.candidates.map((cand) => (
                                      <button
                                        key={cand.profile_url}
                                        type="button"
                                        disabled={resolving}
                                        onClick={() => handlePickAmbiguous(amb.initial, cand)}
                                        className="px-2.5 py-1 rounded-lg bg-[#101c26] hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-500/40 text-left text-[11px] text-slate-200 transition cursor-pointer disabled:opacity-50"
                                      >
                                        <span className="font-semibold">{cand.full_name}</span>
                                        <span className="text-slate-400"> • {cand.designation}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {teacherRequests.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                        Pending Faculty Profile Submissions
                      </h3>
                      {teacherRequests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono-code font-bold text-emerald-300 text-xs">
                                {req.initial}
                              </span>
                              <span className="text-sm font-bold text-slate-100">{req.full_name}</span>
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                                {req.status}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {[req.designation, req.email, req.phone, req.room].filter(Boolean).join(' • ')}
                            </div>
                          </div>
                          {req.status === 'pending' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTeacherReqAction(req.id, 'approve')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTeacherReqAction(req.id, 'reject')}
                                className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold text-xs cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {editingTeacher && (
                    <form
                      onSubmit={handleSaveTeacher}
                      className="bg-[#0f1d28] border border-emerald-500/30 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-300 font-mono-code">
                          Edit Teacher: {editingTeacher.initial}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingTeacher(null)}
                          className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      {/* Search DIU CSE Directory to auto-fill */}
                      <div className="relative">
                        <input
                          type="text"
                          value={dirSearch}
                          onChange={(e) => setDirSearch(e.target.value)}
                          placeholder={
                            resolving
                              ? 'Fetching verified contact details...'
                              : 'Search DIU CSE Directory by name (e.g. Shahrin)...'
                          }
                          className="w-full bg-[#081017] border border-cyan-500/30 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                        />
                        {dirSearch.trim().length >= 2 && directoryList.length > 0 && (
                          <div className="absolute z-20 left-0 right-0 mt-1 bg-[#081017] border border-cyan-500/30 rounded-xl shadow-2xl max-h-44 overflow-y-auto">
                            {directoryList
                              .filter((d) =>
                                d.full_name.toLowerCase().includes(dirSearch.trim().toLowerCase())
                              )
                              .slice(0, 8)
                              .map((d) => (
                                <button
                                  key={d.profile_url}
                                  type="button"
                                  onClick={() => handleFillFromDirectory(d)}
                                  className="w-full text-left px-3 py-2 text-xs hover:bg-cyan-500/15 text-slate-200 flex items-center justify-between gap-2 cursor-pointer"
                                >
                                  <span className="font-semibold truncate">{d.full_name}</span>
                                  <span className="text-[11px] text-slate-400 shrink-0">{d.designation}</span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={editingTeacher.full_name}
                          onChange={(e) => setEditingTeacher({ ...editingTeacher, full_name: e.target.value })}
                          placeholder="Full Name"
                          className="bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                        />
                        <input
                          type="text"
                          value={editingTeacher.designation}
                          onChange={(e) => setEditingTeacher({ ...editingTeacher, designation: e.target.value })}
                          placeholder="Designation"
                          className="bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                        />
                        <input
                          type="email"
                          value={editingTeacher.email}
                          onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })}
                          placeholder="Email"
                          className="bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                        />
                        <input
                          type="text"
                          value={editingTeacher.phone}
                          onChange={(e) => setEditingTeacher({ ...editingTeacher, phone: e.target.value })}
                          placeholder="Mobile Number"
                          className="bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                        />
                        <input
                          type="text"
                          value={editingTeacher.room}
                          onChange={(e) => setEditingTeacher({ ...editingTeacher, room: e.target.value })}
                          placeholder="Room"
                          className="bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                      >
                        Save Profile
                      </button>
                    </form>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      All Faculty Initials ({teachers.length})
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                      {teachers.map((t) => (
                        <button
                          key={t.initial}
                          type="button"
                          onClick={() => openEditTeacher(t)}
                          className="p-2.5 rounded-xl bg-[#101c26] border border-slate-800 hover:border-emerald-500/40 text-left transition cursor-pointer"
                        >
                          <div className="font-mono-code font-bold text-xs text-emerald-300">{t.initial}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {t.full_name || 'Empty profile'}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: SECURITY */}
              {tab === 'security' && (
                <form onSubmit={handleChangePassword} className="max-w-sm space-y-3">
                  <h3 className="text-sm font-bold text-slate-200">Change Admin Password</h3>
                  <input
                    type="password"
                    required
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    placeholder="Current Password"
                    className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    placeholder="New Password (min 6 chars)"
                    className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none"
                  />
                  {pwMsg && <p className="text-xs text-emerald-300">{pwMsg}</p>}
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
