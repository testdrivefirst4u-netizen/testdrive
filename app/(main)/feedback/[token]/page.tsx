"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Star, Loader2, CheckCircle2, Car } from "lucide-react";

interface FeedbackInfo {
  status: string;
  vehicleName: string | null;
  dealerName: string;
  alreadySubmitted: boolean;
}

export default function FeedbackFormPage() {
  const params = useParams();
  const token = params.token as string;

  const [info, setInfo] = useState<FeedbackInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/feedback/${token}`)
      .then((r) => {
        if (!r.ok) { setNotFound(true); return null; }
        return r.json();
      })
      .then((data) => { if (data) setInfo(data); })
      .finally(() => setLoading(false));
  }, [token]);

  async function submit() {
    if (!rating) { setError("Please select a rating"); return; }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/feedback/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, feedback }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Something went wrong"); return; }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
          </div>
        ) : notFound ? (
          <div className="text-center py-8">
            <p className="text-slate-500">This feedback link is invalid.</p>
          </div>
        ) : submitted || info?.alreadySubmitted ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Thanks for your feedback!</h2>
            <p className="text-sm text-slate-500">We appreciate you taking the time to share your experience.</p>
            <Link href="/" className="inline-block mt-6 text-sm text-blue-700 font-semibold hover:underline">Back to Home</Link>
          </div>
        ) : info?.status !== "COMPLETED" ? (
          <div className="text-center py-8">
            <p className="text-slate-500">Feedback isn't available for this booking yet.</p>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-blue-50 border-2 border-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Car className="w-7 h-7 text-blue-700" />
              </div>
              <h1 className="text-xl font-bold text-slate-900">How was your test drive?</h1>
              <p className="text-sm text-slate-500 mt-1">{info?.vehicleName} — {info?.dealerName}</p>
            </div>

            <div className="mb-6">
              <label className="text-xs font-semibold text-slate-500 block mb-2 text-center">Your Rating</label>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)} className="p-1">
                    <Star className={`w-9 h-9 ${n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="text-xs font-semibold text-slate-500 block mb-1.5">Tell us more (optional)</label>
              <textarea
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="What did you like? What could be better?"
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-200 resize-none"
              />
            </div>

            {error && <p className="text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-4">{error}</p>}

            <button
              onClick={submit}
              disabled={submitting}
              className="w-full h-12 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Feedback
            </button>
          </>
        )}
      </div>
    </div>
  );
}
