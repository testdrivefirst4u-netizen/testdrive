"use client";

import { useState, useEffect } from "react";
import { Loader2, BrainCircuit, Eye, EyeOff, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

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

  useEffect(() => {
    fetch("/api/admin/settings?key=anthropic_api_key")
      .then((r) => r.json())
      .then((d) => { if (d.value) setSavedHint(d.value); })
      .catch(() => {});
  }, []);

  async function saveKey() {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "anthropic_api_key", value: apiKey.trim(), label: "Anthropic API Key", group: "ai", type: "string" }),
    });
    if (!res.ok) throw new Error("Failed to save");
    const d = await res.json();
    setSavedHint(d.value || null);
    setApiKey("");
    setShow(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await saveKey();
      toast.success("API key saved");
    } catch {
      toast.error("Failed to save");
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
    } catch {
      setTestResult("error");
      toast.error("Claude connection failed");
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
