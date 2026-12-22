"use client";

import { useState, useEffect } from "react";
import { Loader2, BrainCircuit, Eye, EyeOff, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// Automation settings read by lib/auto-news.ts and lib/vehicle-updates.ts (defaults must match theirs).
const AUTOMATION_DEFAULTS = {
  auto_news_enabled: "true",
  auto_news_per_day: "4",
  auto_news_mode: "publish",
  vehicle_watch_enabled: "true",
  vehicle_price_checks_per_day: "10",
  vehicle_auto_apply_prices: "false",
};
type AutomationKey = keyof typeof AUTOMATION_DEFAULTS;

// Written by lib/cron/record-run.ts after each automatic job.
const JOBS = { auto_news: "Daily news", vehicle_prices: "Price check", vehicle_launches: "New launches", top_ten: "Monthly Top 10 lists" };
type LastRun = { at: string; ok: boolean; message: string };

const AI_FEATURES = [
  { icon: "✍️", title: "Vehicle Description", desc: "Auto-generate rich vehicle descriptions" },
  { icon: "👍", title: "Pros & Cons", desc: "Generate balanced pros and cons for any vehicle" },
  { icon: "💡", title: "Key Highlights", desc: "Extract and generate key feature highlights" },
  { icon: "❓", title: "FAQs", desc: "Generate common questions and answers for vehicles" },
  { icon: "🔍", title: "SEO Content", desc: "Generate meta titles, descriptions, and keywords" },
  { icon: "📝", title: "News Excerpts", desc: "Auto-generate article summaries and excerpts" },
  { icon: "🔄", title: "Comparison Summaries", desc: "AI-powered vehicle comparison conclusions" },
];

export default function AISettingsPage() {
  const [apiKey, setApiKey] = useState(""); // only a NEW key typed by the admin; the saved key never reaches the browser
  const [savedHint, setSavedHint] = useState<string | null>(null); // e.g. "••••••••abcd"
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<"success" | "error" | null>(null);
  const [auto, setAuto] = useState(AUTOMATION_DEFAULTS);
  const [savingAuto, setSavingAuto] = useState(false);
  const [runs, setRuns] = useState<Record<string, LastRun>>({});
  const setA = (k: AutomationKey, v: string) => setAuto((a) => ({ ...a, [k]: v }));

  useEffect(() => {
    fetch("/api/admin/settings?key=anthropic_api_key")
      .then((r) => r.json())
      .then((d) => { if (d.value) setSavedHint(d.value); })
      .catch(() => {});
    Promise.all(
      (Object.keys(AUTOMATION_DEFAULTS) as AutomationKey[]).map((k) =>
        fetch(`/api/admin/settings?key=${k}`).then((r) => r.json()).then((d) => [k, d.value ?? AUTOMATION_DEFAULTS[k]] as const).catch(() => [k, AUTOMATION_DEFAULTS[k]] as const),
      ),
    ).then((pairs) => setAuto(Object.fromEntries(pairs) as typeof AUTOMATION_DEFAULTS));
    fetch("/api/admin/settings?group=automation_status")
      .then((r) => r.json())
      .then((rows: { key: string; value: string }[]) => setRuns(Object.fromEntries(rows.map((s) => [s.key.replace("last_run_", ""), JSON.parse(s.value)]))))
      .catch(() => {});
  }, []);

  async function saveAutomation() {
    setSavingAuto(true);
    try {
      for (const [key, value] of Object.entries(auto)) {
        const res = await fetch("/api/admin/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, value, group: "automation", type: "string", label: key }),
        });
        if (!res.ok) throw new Error();
      }
      toast.success("Automation settings saved");
    } catch {
      toast.error("Failed to save");
    } finally {
      setSavingAuto(false);
    }
  }

  async function saveKey() {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "anthropic_api_key", value: apiKey.trim(), label: "Anthropic API Key", group: "ai", type: "string" }),
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "Failed to save");
    setSavedHint(d.value || null);
    setApiKey("");
    setShow(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveKey();
      toast.success("API key saved");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!apiKey && !savedHint) { toast.error("Enter an API key first"); return; }
    setTesting(true);
    setTestResult(null);
    try {
      // A newly typed key is saved first so the generate route can read it from the DB.
      if (apiKey) await saveKey();

      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field: "description", vehicleName: "Test Car", brand: "Test Brand", type: "CAR" }),
      });
      if (res.ok) {
        setTestResult("success");
        toast.success("Claude connection successful!");
      } else {
        const err = await res.json().catch(() => ({}));
        setTestResult("error");
        toast.error(err.error || "Claude connection failed");
      }
    } catch (e) {
      setTestResult("error");
      toast.error((e as Error).message || "Claude connection failed");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">AI Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Configure Claude (Anthropic) for vehicle content generation</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="bg-orange-100 p-2 rounded-lg">
              <BrainCircuit className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <CardTitle>Claude Configuration</CardTitle>
              <CardDescription>Connect your Anthropic API key</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Anthropic API Key</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  type={show ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={savedHint ? "Paste a new key to replace the saved one" : "sk-ant-..."}
                  autoComplete="off"
                  className="pr-10 font-mono text-sm"
                />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {savedHint && (
              <p className="flex items-center gap-1.5 text-xs text-green-700">
                <CheckCircle className="w-3.5 h-3.5" />
                Key saved, ending in <span className="font-mono">{savedHint}</span>. It is hidden for security.
              </p>
            )}
            <p className="text-xs text-gray-500">
              Get your API key from{" "}
              <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">
                console.anthropic.com/settings/keys
              </a>{" "}
              — key starts with <span className="font-mono">sk-ant-</span>, uses Claude Opus
            </p>
          </div>

          {testResult && (
            <div className={`flex items-center gap-2 text-sm p-3 rounded-lg ${testResult === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
              <CheckCircle className="w-4 h-4" />
              {testResult === "success" ? "API key is valid and working" : "API key is invalid or quota exceeded"}
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={handleSave} className="bg-orange-600 hover:bg-orange-700" disabled={saving || !apiKey}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save API Key
            </Button>
            <Button variant="outline" onClick={handleTest} disabled={testing || (!apiKey && !savedHint)}>
              {testing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Test Connection
            </Button>
          </div>
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Automation</CardTitle>
          <CardDescription>What the AI does by itself every day. Changes apply from the next run.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          <div className="space-y-2 rounded-lg border p-3">
            <p className="font-semibold">Last automatic runs</p>
            {Object.entries(JOBS).map(([k, label]) => {
              const r = runs[k];
              return (
                <div key={k} className="flex flex-wrap gap-x-3 gap-y-0.5">
                  <span className="w-40 text-gray-500">{label}</span>
                  {r ? (
                    <span className={r.ok ? "text-green-700" : "font-medium text-red-700"}>
                      {r.ok ? "Worked" : "Failed"}, {new Date(r.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}: {r.message}
                    </span>
                  ) : (
                    <span className="text-gray-400">No run recorded yet</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="space-y-3">
            <p className="font-semibold">Daily news</p>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={auto.auto_news_enabled === "true"} onChange={(e) => setA("auto_news_enabled", String(e.target.checked))} />
              Write news every morning and Top 10 lists every month
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Label className="w-40">Stories per day</Label>
              <Input type="number" min={1} max={8} className="w-24" value={auto.auto_news_per_day} onChange={(e) => setA("auto_news_per_day", e.target.value)} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Label className="w-40">When a story is written</Label>
              <select className="h-9 rounded-md border px-3" value={auto.auto_news_mode} onChange={(e) => setA("auto_news_mode", e.target.value)}>
                <option value="publish">Publish on schedule</option>
                <option value="review">Save as draft for me to review</option>
              </select>
            </div>
            <p className="text-xs text-gray-500">For Google AdSense, reviewing stories before they go live is safer: Google rejects sites with lots of unchecked automated content.</p>
          </div>
          <div className="space-y-3 border-t pt-4">
            <p className="font-semibold">Vehicle catalogue</p>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={auto.vehicle_watch_enabled === "true"} onChange={(e) => setA("vehicle_watch_enabled", String(e.target.checked))} />
              Check prices and look for new launches every day
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Label className="w-40">Price checks per day</Label>
              <Input type="number" min={5} max={30} className="w-24" value={auto.vehicle_price_checks_per_day} onChange={(e) => setA("vehicle_price_checks_per_day", e.target.value)} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={auto.vehicle_auto_apply_prices === "true"} onChange={(e) => setA("vehicle_auto_apply_prices", String(e.target.checked))} />
              Update prices automatically when they come from the manufacturer's own website
            </label>
            <p className="text-xs text-gray-500">Everything else waits in <a href="/admin/vehicle-updates" className="text-orange-600 hover:underline">Vehicle Updates</a>. New vehicles are always created as hidden drafts.</p>
          </div>
          <Button onClick={saveAutomation} className="bg-orange-600 hover:bg-orange-700" disabled={savingAuto}>
            {savingAuto && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Save automation settings
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI Features Available</CardTitle>
          <CardDescription>Features unlocked when API key is configured</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3">
            {AI_FEATURES.map((f) => (
              <div key={f.title} className="flex items-start gap-3 p-3 border rounded-lg">
                <span className="text-xl">{f.icon}</span>
                <div className="flex-1">
                  <p className="font-medium text-sm">{f.title}</p>
                  <p className="text-xs text-gray-500">{f.desc}</p>
                </div>
                <Badge className={savedHint ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-gray-100 text-gray-500 hover:bg-gray-100"}>
                  {savedHint ? "Ready" : "Needs key"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
