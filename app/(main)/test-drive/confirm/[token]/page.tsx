"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Calendar, Clock, CheckCircle2, XCircle, Loader2, Car, CalendarClock } from "lucide-react";

interface VisitInfo {
  status: string;
  vehicleName: string | null;
  proposedDate: string | null;
  proposedTime: string | null;
  dealerName: string;
}

export default function ConfirmReschedulePage() {
  const params = useParams();
  const token = params.token as string;

  const [visit, setVisit] = useState<VisitInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showOwnTime, setShowOwnTime] = useState(false);
  const [ownDate, setOwnDate] = useState("");
  const [ownTime, setOwnTime] = useState("");
  const [submitting, setSubmitting] = useState<"confirm" | "decline" | "propose" | null>(null);
  const [result, setResult] = useState<"confirmed" | "declined" | "proposed" | null>(null);

  useEffect(() => {
    fetch(`/api/test-drive/confirm/${token}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then((data) => { if (data) setVisit(data); })
      .finally(() => setLoading(false));
  }, [token]);

  async function respond(action: "confirm" | "decline" | "propose", extra?: { date?: string; time?: string }) {
    setSubmitting(action);
    try {
      const res = await fetch(`/api/test-drive/confirm/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (res.ok) {
        setResult(action === "confirm" ? "confirmed" : action === "decline" ? "declined" : "proposed");
      }
    } finally {
      setSubmitting(null);
    }
  }

  const minDate = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
          </div>
        ) : notFound ? (
          <div className="text-center py-8">
            <p className="text-slate-500">This link is invalid or has expired.</p>
          </div>
        ) : result === "confirmed" ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Time Confirmed!</h2>
            <p className="text-sm text-slate-500">Your test drive is booked. We'll be in touch shortly.</p>
            <Link href="/" className="inline-block mt-6 text-sm text-blue-700 font-semibold hover:underline">Back to Home</Link>
          </div>
        ) : result === "proposed" ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-blue-50 border-2 border-blue-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <CalendarClock className="w-8 h-8 text-blue-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Sent to the Dealer</h2>
            <p className="text-sm text-slate-500">We've asked {visit?.dealerName} to confirm your preferred time. You'll get an email once they respond.</p>
            <Link href="/" className="inline-block mt-6 text-sm text-blue-700 font-semibold hover:underline">Back to Home</Link>
          </div>
        ) : result === "declined" ? (
          <div className="text-center py-8">
            <p className="text-slate-700 font-semibold">No problem — this request has been cancelled.</p>
            <Link href="/test-drive" className="inline-block mt-6 text-sm text-blue-700 font-semibold hover:underline">Book a Different Time</Link>
          </div>
        ) : visit?.status !== "RESCHEDULE_PROPOSED" ? (
          <div className="text-center py-8">
            <p className="text-slate-500">This request has already been handled.</p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-amber-50 border-2 border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Car className="w-7 h-7 text-amber-600" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">New Time Suggested</h1>
              <p className="text-sm text-slate-500 mt-1">{visit.dealerName} suggested a different slot for your {visit.vehicleName ?? "test drive"}</p>
            </div>

            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 space-y-3 mb-6">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span className="font-semibold text-slate-800">
                  {visit.proposedDate ? new Date(visit.proposedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-amber-600" />
                <span className="font-semibold text-slate-800">{visit.proposedTime ?? "—"}</span>
              </div>
            </div>

            {!showOwnTime ? (
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => respond("confirm")}
                  disabled={!!submitting}
                  className="w-full h-12 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting === "confirm" ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Confirm This Time
                </button>
                <button
                  onClick={() => setShowOwnTime(true)}
                  disabled={!!submitting}
                  className="w-full h-12 border border-blue-200 text-blue-700 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <CalendarClock className="w-4 h-4" />
                  Suggest My Own Time Instead
                </button>
                <button
                  onClick={() => respond("decline")}
                  disabled={!!submitting}
                  className="w-full h-12 border border-slate-200 text-slate-600 font-semibold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting === "decline" ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Doesn't Work For Me
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">Pick a date and time that works for you — we'll send it to the dealer to confirm.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Date</label>
                    <input type="date" value={ownDate} min={minDate} onChange={(e) => setOwnDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1.5">Time</label>
                    <input type="time" value={ownTime} onChange={(e) => setOwnTime(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowOwnTime(false)}
                    disabled={!!submitting}
                    className="flex-1 h-12 border border-slate-200 text-slate-600 font-semibold rounded-xl disabled:opacity-60"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => respond("propose", { date: ownDate, time: ownTime })}
                    disabled={!!submitting || !ownDate || !ownTime}
                    className="flex-1 h-12 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submitting === "propose" && <Loader2 className="w-4 h-4 animate-spin" />}
                    Send to Dealer
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
