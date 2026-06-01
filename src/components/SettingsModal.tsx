"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Key, Github, Database, CheckCircle2, AlertCircle } from "lucide-react";
import { AppSettings, loadSettings, saveSettings } from "@/lib/settings";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
}

interface SourceStatusInfo {
  name: string;
  connected: boolean;
  command: string;
}

const SOURCE_COMMANDS: SourceStatusInfo[] = [
  { name: "GitHub", connected: false, command: "coral source add github --token <GITHUB_TOKEN>" },
  { name: "Sentry", connected: false, command: "coral source add sentry --auth-token <TOKEN> --org <ORG>" },
  { name: "Slack", connected: false, command: "coral source add slack --token <BOT_TOKEN>" },
  { name: "PagerDuty", connected: false, command: "coral source add pagerduty --api-key <KEY>" },
];

export function SettingsModal({ open, onClose, onSave }: SettingsModalProps) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [saved, setSaved] = useState(false);
  const [sources, setSources] = useState<SourceStatusInfo[]>(SOURCE_COMMANDS);
  const [activeTab, setActiveTab] = useState<"api" | "repo" | "sources">("api");

  useEffect(() => {
    if (open) {
      setSettings(loadSettings());
      setSaved(false);
      fetchSourceStatus();
    }
  }, [open]);

  async function fetchSourceStatus() {
    try {
      const res = await fetch("/api/status");
      if (res.ok) {
        const data = await res.json();
        if (data.sources) {
          setSources((prev) =>
            prev.map((s) => ({
              ...s,
              connected: data.sources.some(
                (ds: { name: string; connected: boolean }) =>
                  ds.name.toLowerCase() === s.name.toLowerCase() && ds.connected
              ),
            }))
          );
        }
      }
    } catch {
      // status API unavailable — keep defaults
    }
  }

  function handleSave() {
    saveSettings(settings);
    onSave(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", duration: 0.3 }}
            className="relative w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#12121a] shadow-2xl shadow-black/50"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
              <h2 className="text-base font-semibold text-white">Settings</h2>
              <button onClick={onClose} className="p-1.5 rounded-lg text-white/40 hover:text-white/70 hover:bg-white/[0.05] transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 px-6 pt-4">
              {([
                { id: "api", label: "API Keys", icon: <Key size={12} /> },
                { id: "repo", label: "Repository", icon: <Github size={12} /> },
                { id: "sources", label: "Sources", icon: <Database size={12} /> },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
                      : "text-white/40 hover:text-white/60 border border-transparent"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-4 min-h-[240px]">
              {activeTab === "api" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-white/50 mb-1.5 font-medium">Groq API Key</label>
                    <input
                      type="password"
                      value={settings.groqApiKey}
                      onChange={(e) => setSettings({ ...settings, groqApiKey: e.target.value })}
                      placeholder="gsk_..."
                      className="w-full px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/90 placeholder:text-white/20 outline-none focus:border-indigo-500/40 transition-colors"
                    />
                    <p className="mt-1.5 text-[11px] text-white/30">
                      Get your key at{" "}
                      <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400/70 hover:text-indigo-400">
                        console.groq.com
                      </a>
                      . If empty, the server-side GROQ_API_KEY env var is used.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "repo" && (
                <div className="space-y-4">
                  <p className="text-xs text-white/40">
                    Configure the GitHub repository to query. These values are injected into all SQL queries automatically.
                  </p>
                  <div>
                    <label className="block text-xs text-white/50 mb-1.5 font-medium">Owner</label>
                    <input
                      type="text"
                      value={settings.githubOwner}
                      onChange={(e) => setSettings({ ...settings, githubOwner: e.target.value })}
                      placeholder="withcoral"
                      className="w-full px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/90 placeholder:text-white/20 outline-none focus:border-indigo-500/40 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-white/50 mb-1.5 font-medium">Repository</label>
                    <input
                      type="text"
                      value={settings.githubRepo}
                      onChange={(e) => setSettings({ ...settings, githubRepo: e.target.value })}
                      placeholder="coral"
                      className="w-full px-3 py-2.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/90 placeholder:text-white/20 outline-none focus:border-indigo-500/40 transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeTab === "sources" && (
                <div className="space-y-3">
                  <p className="text-xs text-white/40">
                    Coral data sources. Run these commands to connect sources to your Coral instance.
                  </p>
                  {sources.map((source) => (
                    <div key={source.name} className="flex items-start gap-3 p-3 rounded-lg border border-white/[0.06] bg-white/[0.02]">
                      <div className="mt-0.5">
                        {source.connected ? (
                          <CheckCircle2 size={14} className="text-emerald-400" />
                        ) : (
                          <AlertCircle size={14} className="text-white/25" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-white/70">{source.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                            source.connected
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-white/[0.05] text-white/30"
                          }`}>
                            {source.connected ? "Connected" : "Not connected"}
                          </span>
                        </div>
                        <code className="block mt-1.5 text-[10px] text-white/30 font-mono break-all leading-relaxed">
                          {source.command}
                        </code>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/[0.06]">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-white/50 hover:text-white/70 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-indigo-500 text-white hover:bg-indigo-400 transition-colors active:scale-95"
              >
                {saved ? "Saved!" : "Save Settings"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
