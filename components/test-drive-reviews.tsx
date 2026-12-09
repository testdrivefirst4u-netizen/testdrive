"use client";

import { useEffect, useState } from "react";
import { Quote } from "lucide-react";

interface Review {
  id: string;
  customerName: string;
  vehicleName: string | null;
  dealerName: string;
  city: string;
  text: string | null;
  date: string | null;
}

export default function TestDriveReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    fetch("/api/reviews/test-drive")
      .then((r) => r.json())
      .then((d) => setReviews(Array.isArray(d.reviews) ? d.reviews : []))
      .catch(() => {});
  }, []);

  if (reviews.length === 0) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 pb-12">
      <h2 className="text-lg font-bold text-slate-900 mb-4">What customers say after their test drive</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {reviews.map((r) => (
          <div key={r.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
            <Quote className="w-5 h-5 text-blue-200 mb-2" />
            <p className="text-sm text-slate-700 leading-relaxed line-clamp-4">{r.text}</p>
            <div className="mt-3 pt-3 border-t border-slate-50 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">{r.customerName}</p>
                <p className="text-xs text-slate-400">{r.vehicleName ?? "Test drive"} · {r.city}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
