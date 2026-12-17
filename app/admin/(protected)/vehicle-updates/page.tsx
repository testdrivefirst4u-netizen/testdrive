"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Sparkles, Check, X, ExternalLink, TrendingUp, TrendingDown, CarFront } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatPrice } from "@/lib/price";

type Update = {
  id: string; kind: "price" | "new_vehicle"; status: "pending" | "applied" | "dismissed"; vehicleId: string | null;
  title: string; summary: string | null; createdAt: string;
  data: Record<string, unknown>; sources: { title: string; url: string }[] | null;
};

const range = (a?: unknown, b?: unknown) => {
  const min = Number(a) || 0, max = Number(b) || 0;
  if (!min) return "—";
  return max && max !== min ? `${formatPrice(min)} – ${formatPrice(max)}` : formatPrice(min);
};

const FIELDS: [string, string][] = [
  ["type", "Type"], ["bodyType", "Body"], ["launchDate", "Launched"], ["engine", "Engine"], ["power", "Power"], ["torque", "Torque"],
  ["transmission", "Gearbox"], ["mileage", "Mileage"], ["batteryCapacity", "Battery"], ["range", "Range"], ["motorPower", "Motor"], ["seatingCapacity", "Seats"],
];

export default function VehicleUpdatesPage() {
  const [tab, setTab] = useState<"pending" | "applied" | "dismissed">("pending");
  const [updates, setUpdates] = useState<Update[]>([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [running, setRunning] = useState<"prices" | "launches" | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await (await fetch(`/api/admin/vehicle-updates?status=${tab}`)).json();
      setUpdates(d.updates ?? []);
      setPending(d.pending ?? 0);
    } finally {
      setLoading(false);
    }
  }, [tab]);
  useEffect(() => { load(); }, [load]);

  async function act(id: string, action: "apply" | "dismiss") {
    setBusy(id);
    try {
      const res = await fetch("/api/admin/vehicle-updates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      const u = updates.find((x) => x.id === id);
      if (action === "apply" && u?.kind === "new_vehicle") {
        toast.success("Draft listing created. Add photos, variants and colours, then publish.", {
          action: { label: "Open", onClick: () => (window.location.href = `/admin/vehicles/${d.vehicleId}`) },
        });
      } else toast.success(action === "apply" ? "Price updated" : "Dismissed");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function run(kind: "prices" | "launches") {
    setRunning(kind);
    toast.info(kind === "prices" ? "Checking prices online… this takes 1–3 minutes" : "Searching for new launches… this takes 1–3 minutes");
    try {
      const res = await fetch("/api/admin/vehicle-updates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ run: kind }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      toast.success(kind === "prices" ? `Checked ${d.checked} vehicles, ${d.changes.length} price change(s) found` : `${d.found.length} new launch(es) found`);
      setTab("pending");
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Vehicle Updates</h1>
          <p className="text-sm text-gray-500 mt-1">
            Every day the AI re-checks catalogue prices and looks for new launches in India. Review what it found and apply or dismiss.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => run("prices")} disabled={!!running}>
            {running === "prices" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Check prices now
          </Button>
          <Button variant="outline" size="sm" onClick={() => run("launches")} disabled={!!running}>
            {running === "launches" ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            Find new launches
          </Button>
        </div>
      </div>

      <div className="flex gap-1 border-b">
        {(["pending", "applied", "dismissed"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize border-b-2 -mb-px ${tab === t ? "border-orange-600 text-orange-600" : "border-transparent text-gray-500 hover:text-gray-800"}`}>
            {t}{t === "pending" && pending > 0 && <span className="ml-1.5 rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] text-white">{pending}</span>}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
      ) : updates.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-sm text-gray-500">
          {tab === "pending" ? "Nothing to review. The next automatic check runs tomorrow morning." : `No ${tab} updates yet.`}
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {updates.map((u) => {
            const d = u.data;
            const up = u.kind === "price" && Number(d.priceMin) > Number(d.oldMin);
            return (
              <Card key={u.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        {u.kind === "price" ? (
                          <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Price change</Badge>
                        ) : (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100">New launch</Badge>
                        )}
                        {u.kind === "price" && Boolean(d.official) && <Badge variant="outline">Official website</Badge>}
                        <span className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                      </div>
                      <p className="font-semibold">{u.kind === "price" ? u.title.split(":")[0] : u.title}</p>
                    </div>
                    {u.status === "pending" ? (
                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" className="bg-orange-600 hover:bg-orange-700" disabled={busy === u.id} onClick={() => act(u.id, "apply")}>
                          {busy === u.id ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Check className="w-4 h-4 mr-1" />}
                          {u.kind === "price" ? "Update price" : "Create draft"}
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busy === u.id} onClick={() => act(u.id, "dismiss")}>
                          <X className="w-4 h-4 mr-1" /> Dismiss
                        </Button>
                      </div>
                    ) : u.vehicleId ? (
                      <Link href={`/admin/vehicles/${u.vehicleId}`} className="text-sm text-orange-600 hover:underline shrink-0">Open vehicle →</Link>
                    ) : null}
                  </div>

                  {u.kind === "price" ? (
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      <span className="text-gray-500 line-through">{range(d.oldMin, d.oldMax)}</span>
                      {up ? <TrendingUp className="w-4 h-4 text-red-500" /> : <TrendingDown className="w-4 h-4 text-green-600" />}
                      <span className="font-semibold">{range(d.priceMin, d.priceMax)}</span>
                      <span className="text-xs text-gray-400">ex-showroom · variant prices are not changed</span>
                    </div>
                  ) : (
                    <div className="space-y-2 text-sm">
                      <p className="font-semibold">{range(d.priceMin, d.priceMax)} <span className="text-xs font-normal text-gray-400">ex-showroom</span></p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                        {FIELDS.filter(([k]) => d[k]).map(([k, label]) => (
                          <span key={k}><span className="text-gray-400">{label}:</span> {String(d[k])}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {u.summary && <p className="text-sm text-gray-600">{u.summary}</p>}
                  {!!u.sources?.length && (
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                      {u.sources.map((s) => (
                        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gray-500 hover:text-orange-600">
                          <ExternalLink className="w-3 h-3" />{s.title}
                        </a>
                      ))}
                    </div>
                  )}
                  {u.kind === "new_vehicle" && u.status === "pending" && (
                    <p className="flex items-center gap-1.5 text-xs text-gray-400"><CarFront className="w-3.5 h-3.5" />Creates a hidden draft listing. You add photos, variants and colours, then publish.</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
