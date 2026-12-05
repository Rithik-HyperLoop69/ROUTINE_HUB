import React, { useEffect, useState } from 'react';
import { X, Phone, Mail, Building2, Calendar, Clock, CheckCircle2 } from 'lucide-react';
import { DAYS, mergeConsecutiveClasses, getInitialsColor } from '../utils/routineHelpers';

export default function TeacherModal({ initial, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    designation: '',
    email: '',
    phone: '',
    room: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!initial) return;
    setClosing(false);
    setLoading(true);
    setShowSubmitForm(false);
    setSubmitMsg('');
    setErrorMsg('');
    fetch(`/api/teachers/${encodeURIComponent(initial)}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json);
        setForm({
          full_name: json.teacher?.full_name || '',
          designation: json.teacher?.designation || '',
          email: json.teacher?.email || '',
          phone: json.teacher?.phone || '',
          room: json.teacher?.room || '',
        });
      })
      .finally(() => setLoading(false));
  }, [initial]);

  if (!initial) return null;

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 200);
  };

  const teacher = data?.teacher || { initial };
  const mergedSchedule = mergeConsecutiveClasses(data?.schedule || []);
  const hasContact = Boolean(teacher.email || teacher.phone || teacher.room);

  const handleSubmitProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSubmitMsg('');
    try {
      const res = await fetch('/api/teachers/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initial, ...form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to submit');
      setSubmitMsg(json.message);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm ${
        closing ? 'animate-fadeOut' : 'animate-fadeIn'
      }`}
    >
      <div
        className={`relative w-full max-w-lg bg-[#0c151d] border border-emerald-500/20 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col ${
          closing ? 'animate-modalFadeOut' : 'animate-modalFadeIn'
        }`}
      >
        {/* Header */}
        <div className="relative card-anim-theory overflow-hidden pt-7 pb-5 px-6 text-center border-b border-slate-800/80 shrink-0">
          <div className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-emerald-500/15 blur-2xl card-orb-glow" />
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {teacher.photo_url ? (
            <img
              src={teacher.photo_url}
              alt={initial}
              className="w-16 h-16 mx-auto rounded-full object-cover border-2 border-emerald-400/60 mb-3 shadow-lg"
            />
          ) : (
            <div
              className={`w-16 h-16 mx-auto rounded-full bg-gradient-to-br ${getInitialsColor(
                initial
              )} p-0.5 mb-3 shadow-lg`}
            >
              <div className="w-full h-full rounded-full bg-[#091219] flex items-center justify-center font-bold font-mono-code text-base text-slate-100">
                {initial}
              </div>
            </div>
          )}

          <h2 className="text-lg font-bold text-slate-100">
            {teacher.full_name ? `${teacher.full_name} (${initial})` : `Faculty Initial: ${initial}`}
          </h2>
          {teacher.designation && (
            <p className="text-xs text-slate-400 mt-0.5">{teacher.designation}</p>
          )}

          {/* Contact Chips (empty initially as requested) */}
          {hasContact ? (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
              {teacher.email && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101d28] border border-slate-700 text-slate-300">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{teacher.email}</span>
                </span>
              )}
              {teacher.phone && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101d28] border border-slate-700 text-slate-300 font-mono-code">
                  <Phone className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{teacher.phone}</span>
                </span>
              )}
              {teacher.room && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101d28] border border-slate-700 text-slate-300 font-mono-code">
                  <Building2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>{teacher.room}</span>
                </span>
              )}
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-slate-500">
              Contact details (email, phone, desk room) are currently empty.
            </p>
          )}

          {/* Call & Mail Action Buttons */}
          {(teacher.phone || teacher.email) && (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <a
                href={teacher.phone ? `tel:${teacher.phone}` : undefined}
                className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                  teacher.phone
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800/60 text-slate-500 pointer-events-none'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call</span>
              </a>
              <a
                href={teacher.email ? `mailto:${teacher.email}` : undefined}
                className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                  teacher.email
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950'
                    : 'bg-slate-800/60 text-slate-500 pointer-events-none'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Mail</span>
              </a>
            </div>
          )}

          {/* Submit Profile Link */}
          <div className="mt-3.5 bg-[#091219] border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-400">
            Faculty not listed or details missing?{' '}
            <button
              type="button"
              onClick={() => setShowSubmitForm(!showSubmitForm)}
              className="text-emerald-400 hover:text-emerald-300 underline font-semibold cursor-pointer"
            >
              {showSubmitForm ? 'Hide form' : 'Submit your profile for approval.'}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {showSubmitForm && (
            <form
              onSubmit={handleSubmitProfile}
              className="bg-[#101c26] border border-emerald-500/25 rounded-2xl p-4 space-y-3"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Submit Faculty Profile ({initial})
              </div>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Full Name (e.g. Ms Shahrin Khan)"
                className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="Designation (e.g. Lecturer)"
                  className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                  placeholder="Desk Room (e.g. KT-316)"
                  className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="DIU Email"
                  className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Mobile Number"
                  className="w-full bg-[#081017] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              {submitMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{submitMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit for Admin Approval'}
              </button>
            </form>
          )}

          {/* Weekly Schedule */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>Weekly Schedule</span>
              </div>
              <span className="text-xs text-slate-400 font-mono-code">
                {mergedSchedule.length} classes
              </span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading schedule...</div>
            ) : mergedSchedule.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No classes found for {initial}.
              </div>
            ) : (
              DAYS.map((d) => {
                const items = mergedSchedule.filter((s) => s.day === d.key);
                if (items.length === 0) return null;
                return (
                  <div key={d.key} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>{d.key}</span>
                    </div>
                    {items.map((item) => (
                      <div
                        key={`${item.id}-${item.time_slot}`}
                        className={`relative overflow-hidden border border-slate-800 hover:border-emerald-500/35 rounded-xl p-3.5 space-y-1.5 transition ${
                          item.is_lab ? 'card-anim-lab' : 'card-anim-theory'
                        }`}
                      >
                        <div
                          className={`pointer-events-none absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl card-orb-glow ${
                            item.is_lab ? 'bg-amber-500/15' : 'bg-emerald-500/15'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-100">
                            {item.course_name}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono-code text-[11px] font-bold">
                            {item.section_raw}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono-code">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-cyan-400" />
                            {item.time_slot}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-amber-400" />
                            {item.room}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
