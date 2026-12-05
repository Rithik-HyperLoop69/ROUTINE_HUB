import React, { useState, useEffect } from 'react';
import { X, Crown, CreditCard, Users, Mail, Phone, Share2, History, UserPlus, CheckCircle2 } from 'lucide-react';
import CrShareCardModal from './CrShareCardModal';
import FluxLines from './FluxLines';

export default function CrModal({ isOpen, onClose, batchSection, cr, crHistory }) {
  const [tab, setTab] = useState('card');
  const [shareOpen, setShareOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [form, setForm] = useState({
    name: '',
    student_id: '',
    email: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) setClosing(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 200);
  };

  const initials = cr?.name
    ? cr.name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CR';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSubmitMsg('');
    try {
      const res = await fetch('/api/cr/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batch_section: batchSection,
          ...form,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed');
      setSubmitMsg(json.message);
      setForm({ name: '', student_id: '', email: '', phone: '' });
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm ${
        closing ? 'animate-fadeOut' : 'animate-fadeIn'
      }`}
    >
      <div
        className={`relative w-full max-w-md bg-[#0c151d] border border-emerald-500/20 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col ${
          closing ? 'animate-modalFadeOut' : 'animate-modalFadeIn'
        }`}
      >
        {/* Animated FluxLines Background */}
        <div className="absolute inset-0 pointer-events-none z-0 opacity-65">
          <FluxLines
            colors={['#10b981', '#619415', '#393d15']}
            glow={0.75}
            rimWidth={0.25}
            lineWidth={1}
            flowDirection="down"
            mouseInteraction
            clickSwirl
            speed={0.4}
            scale={0.7}
            turbulence={0.55}
            fluidity={0.03}
            mouseStrength={0.75}
            mouseRadius={0.33}
          />
        </div>

        {/* Top gradient header */}
        <div className="relative z-10 bg-gradient-to-b from-emerald-950/55 via-[#0e1b26]/70 to-[#0c151d]/80 pt-7 pb-5 px-6 text-center border-b border-slate-800/70 backdrop-blur-[2px]">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 p-0.5 shadow-lg shadow-emerald-500/20 mb-3">
            <div className="w-full h-full rounded-full bg-[#091219] flex items-center justify-center text-lg font-bold text-emerald-300">
              {initials}
            </div>
          </div>

          <h2 className="text-lg font-bold text-slate-100">
            {cr ? cr.name : `Section ${batchSection}`}
          </h2>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20">
            <Crown className="w-3.5 h-3.5" />
            <span>Class Representative</span>
          </div>

          {/* Modal Tabs */}
          <div className="mt-4 flex gap-2 bg-[#081017] p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('card')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'card' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CR Info
            </button>
            <button
              type="button"
              onClick={() => setTab('apply')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === 'apply' ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Apply / Update CR
            </button>
          </div>
        </div>

        <div className="relative z-10 p-6 overflow-y-auto space-y-4">
          {tab === 'card' ? (
            <>
              {cr ? (
                <div className="space-y-3">
                  <div className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <CreditCard className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Student ID</span>
                    </div>
                    <div className="text-sm font-bold font-mono-code text-slate-100">{cr.student_id}</div>
                  </div>

                  <div className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Batch</span>
                    </div>
                    <div className="text-sm font-bold font-mono-code text-slate-100">{cr.batch_section}</div>
                  </div>

                  {cr.email && (
                    <div className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                        <Mail className="w-3.5 h-3.5 text-amber-400" />
                        <span>Email</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-100 break-all">{cr.email}</div>
                    </div>
                  )}

                  {cr.phone && (
                    <div className="bg-[#101c26] border border-slate-800 rounded-xl p-3.5">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                        <Phone className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Phone</span>
                      </div>
                      <div className="text-sm font-semibold font-mono-code text-slate-100">{cr.phone}</div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share CR Card</span>
                  </button>
                </div>
              ) : (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm text-slate-400">
                    No Class Representative has been approved yet for{' '}
                    <span className="font-mono-code text-emerald-300 font-semibold">{batchSection}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('apply')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 text-xs font-bold transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Submit CR Request for Admin Approval</span>
                  </button>
                </div>
              )}

              {crHistory && crHistory.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                    <History className="w-3.5 h-3.5 text-emerald-400" />
                    <span>CR History</span>
                  </div>
                  {crHistory.map((h) => (
                    <div
                      key={h.id}
                      className="bg-[#101c26] border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-200">{h.name}</div>
                        <div className="text-slate-500 mt-0.5 font-mono-code">
                          {h.start_date} – {h.end_date || 'Present'}
                        </div>
                      </div>
                      <span className="font-mono-code text-slate-400">{h.student_id}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                CR requests require <strong>Admin approval</strong> before appearing publicly on the routine.
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Umme Nabin Upoma"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Student ID *</label>
                <input
                  type="text"
                  required
                  value={form.student_id}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                  placeholder="e.g. 253-15-706"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 font-mono-code outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">DIU Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="e.g. 253-15-706@diu.edu.bd"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Optional"
                  className="w-full bg-[#081017] border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 font-mono-code outline-none"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              {submitMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{submitMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit CR Request'}
              </button>
            </form>
          )}
        </div>
      </div>

      <CrShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        cr={cr}
        batchSection={batchSection}
      />
    </div>
  );
}
