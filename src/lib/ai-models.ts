export type AIProvider =
  | "apinex"
  | "free"
  | "gemini"
  | "claude"
  | "gpt"
  | "deepseek"
  | "grok"
  | "kimi"
  | "glm"
  | "qwen"
  | "mimo"
  | "minimax"
  | "muse"
  | "tencent"
  | "jev"
  | "groq"
  | "openrouter"
  | "hub";

export type ModelOption = { id: string; label: string; free?: boolean };

export type ProviderMeta = {
  id: AIProvider;
  label: string;
  icon: string;
  color: string;
};

export const PROVIDERS: ProviderMeta[] = [
  { id: "apinex", label: "APInex (all)", icon: "⚡", color: "#f59e0b" },
  { id: "free", label: "Free models", icon: "🎁", color: "#10b981" },
  { id: "gemini", label: "Google Gemini", icon: "✦", color: "#4285F4" },
  { id: "claude", label: "Anthropic Claude", icon: "✶", color: "#D97706" },
  { id: "gpt", label: "OpenAI GPT", icon: "◎", color: "#10a37f" },
  { id: "deepseek", label: "DeepSeek", icon: "🐋", color: "#4F46E5" },
  { id: "grok", label: "xAI Grok", icon: "✕", color: "#e8e8e8" },
  { id: "kimi", label: "Moonshot Kimi", icon: "🌙", color: "#6366F1" },
  { id: "glm", label: "Zhipu GLM", icon: "▣", color: "#0EA5E9" },
  { id: "qwen", label: "Alibaba Qwen", icon: "通", color: "#FF6A00" },
  { id: "mimo", label: "Xiaomi MiMo", icon: "📱", color: "#FF6900" },
  { id: "minimax", label: "MiniMax", icon: "▲", color: "#EF4444" },
  { id: "muse", label: "Muse", icon: "✧", color: "#A855F7" },
  { id: "tencent", label: "Tencent HY", icon: "◆", color: "#17A2B8" },
  { id: "jev", label: "Jev Group", icon: "⚡", color: "#22C55E" },
  { id: "groq", label: "Groq", icon: "◈", color: "#F55036" },
  { id: "openrouter", label: "OpenRouter", icon: "⬡", color: "#6566F1" },
  { id: "hub", label: "API Hub", icon: "☁", color: "#64748b" },
];

const APINEX_FREE: ModelOption[] = [
  { id: "free/qwen4-35B-A3B", label: "Qwen4 35B A3B", free: true },
  { id: "free/qwen-3.8-max", label: "Qwen 3.8 MAX", free: true },
  { id: "free/kimi-k3", label: "Kimi K3", free: true },
  { id: "free/kimi-k2.8", label: "Kimi K2.8", free: true },
  { id: "free/glm-5.3-flash", label: "GLM 5.3 Flash", free: true },
  { id: "free/glm-5.3", label: "GLM 5.3", free: true },
  { id: "free/glm-5.3-flashx", label: "GLM 5.3 FlashX", free: true },
  { id: "free/deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash", free: true },
  { id: "free/deepseek-v4-flash-0731", label: "DeepSeek V4 Flash", free: true },
  { id: "free/deepseek-v4-pro-0813", label: "DeepSeek V4 Pro", free: true },
  { id: "free/muse-spark-1.3", label: "Muse Spark 1.3", free: true },
  { id: "free/minimax-m3.1-flash", label: "MiniMax M3.1 Flash", free: true },
  { id: "free/minimax-m3", label: "MiniMax M3", free: true },
  { id: "free/gpt-6-luna", label: "GPT 6 Luna", free: true },
  { id: "free/mimo-v2.6-flash", label: "MiMo V2.6 Flash", free: true },
  { id: "free/mimo-v2.6-pro", label: "MiMo V2.6 Pro", free: true },
  { id: "free/claude-sonnet-4.6", label: "Claude 4.6 Sonnet", free: true },
  { id: "free/claude-opus-4.6", label: "Claude 4.6 Opus", free: true },
  { id: "free/gemini-3.1-pro", label: "Gemini 3.1 Pro", free: true },
  { id: "free/gemini-3.8-flash", label: "Gemini 3.8 Flash", free: true },
  { id: "free/gemini-4-hydrogen", label: "Gemini 4 Hydrogen", free: true },
  { id: "free/hy4-flash", label: "HY4 Flash", free: true },
  { id: "free/hy4", label: "HY 4", free: true },
  { id: "free/drex-v2.0", label: "Drex 2.0", free: true },
  { id: "free/jev-1.13", label: "Jev 1.13", free: true },
];

export const MODELS: Record<AIProvider, ModelOption[]> = {
  apinex: [
    ...APINEX_FREE,
    { id: "gpt-6.3-astra", label: "GPT 6.3 Astra" },
    { id: "gpt-6.2-sol", label: "GPT 6.2 Sol" },
    { id: "gpt-6.1-terra", label: "GPT 6.1 Terra" },
    { id: "gpt-6-luna", label: "GPT 6 Luna" },
    { id: "claude-sonnet-5.5", label: "Claude Sonnet 5.5" },
    { id: "claude-opus-5.5", label: "Claude Opus 5.5" },
    { id: "claude-haiku-5.5", label: "Claude Haiku 5.5" },
    { id: "claude-fable-5.2", label: "Claude Fable 5.2" },
    { id: "gemini-4-argon", label: "Gemini 4 Argon" },
    { id: "gemini-4-neon", label: "Gemini 4 Neon" },
    { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
    { id: "gemini-4-carbon", label: "Gemini 4 Carbon" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
    { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash" },
    { id: "deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash" },
    { id: "deepseek-v4.1-flash-1214", label: "DeepSeek V4.1 Flash 1214" },
    { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro" },
    { id: "grok-4.7", label: "Grok 4.7" },
    { id: "kimi-k3.1-pro", label: "Kimi K3.1 Pro" },
    { id: "kimi-k3", label: "Kimi K3" },
    { id: "glm-5.3-flash", label: "GLM 5.3 Flash" },
    { id: "glm-5.4", label: "GLM 5.4" },
    { id: "mimo-v2.6-flash", label: "MiMo V2.6 Flash" },
    { id: "mimo-v2.6-pro", label: "MiMo V2.6 Pro" },
    { id: "minimax-m3.1-flash", label: "MiniMax M3.1 Flash" },
    { id: "minimax-m4", label: "MiniMax M4" },
    { id: "muse-spark-1.3", label: "Muse Spark 1.3" },
    { id: "muse-ember-1.1", label: "Muse Ember 1.1" },
    { id: "muse-wonder", label: "Muse Wonder" },
    { id: "hy4-preview", label: "Tencent HY4" },
    { id: "drex-v2.0", label: "Drex 2.0" },
    { id: "jev-1.13", label: "Jev 1.13" },
  ],
  free: APINEX_FREE,
  gemini: [
    { id: "free/gemini-3.8-flash", label: "Gemini 3.8 Flash (free)", free: true },
    { id: "free/gemini-3.1-pro", label: "Gemini 3.1 Pro (free)", free: true },
    { id: "free/gemini-4-hydrogen", label: "Gemini 4 Hydrogen (free)", free: true },
    { id: "gemini-4-argon", label: "Gemini 4 Argon" },
    { id: "gemini-4-neon", label: "Gemini 4 Neon" },
    { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
    { id: "gemini-4-carbon", label: "Gemini 4 Carbon" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
    { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash (direct)" },
  ],
  claude: [
    { id: "free/claude-sonnet-4.6", label: "Claude 4.6 Sonnet (free)", free: true },
    { id: "free/claude-opus-4.6", label: "Claude 4.6 Opus (free)", free: true },
    { id: "claude-sonnet-5.5", label: "Claude Sonnet 5.5" },
    { id: "claude-opus-5.5", label: "Claude Opus 5.5" },
    { id: "claude-haiku-5.5", label: "Claude Haiku 5.5" },
    { id: "claude-fable-5.2", label: "Claude Fable 5.2" },
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
  ],
  gpt: [
    { id: "free/gpt-6-luna", label: "GPT 6 Luna (free)", free: true },
    { id: "gpt-6.3-astra", label: "GPT 6.3 Astra" },
    { id: "gpt-6.2-sol", label: "GPT 6.2 Sol" },
    { id: "gpt-6.1-terra", label: "GPT 6.1 Terra" },
    { id: "gpt-6-luna", label: "GPT 6 Luna" },
    { id: "gpt-4o-mini", label: "GPT-4o Mini (direct)" },
    { id: "gpt-4o", label: "GPT-4o (direct)" },
  ],
  deepseek: [
    { id: "free/deepseek-v4.1-flash", label: "V4.1 Flash (free)", free: true },
    { id: "free/deepseek-v4-flash-0731", label: "V4 Flash (free)", free: true },
    { id: "free/deepseek-v4-pro-0813", label: "V4 Pro (free)", free: true },
    { id: "deepseek-v4-flash", label: "DeepSeek V4 Flash" },
    { id: "deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash" },
    { id: "deepseek-v4.1-flash-1214", label: "DeepSeek V4.1 Flash 1214" },
    { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro" },
  ],
  grok: [
    { id: "grok-4.7", label: "Grok 4.7" },
    { id: "grok-2-latest", label: "Grok 2 Latest" },
    { id: "grok-beta", label: "Grok Beta" },
  ],
  kimi: [
    { id: "free/kimi-k3", label: "Kimi K3 (free)", free: true },
    { id: "free/kimi-k2.8", label: "Kimi K2.8 (free)", free: true },
    { id: "kimi-k3.1-pro", label: "Kimi K3.1 Pro" },
    { id: "kimi-k3", label: "Kimi K3" },
    { id: "moonshot-v1-32k", label: "Moonshot 32k" },
  ],
  glm: [
    { id: "free/glm-5.3-flash", label: "GLM 5.3 Flash (free)", free: true },
    { id: "free/glm-5.3", label: "GLM 5.3 (free)", free: true },
    { id: "free/glm-5.3-flashx", label: "GLM 5.3 FlashX (free)", free: true },
    { id: "glm-5.3-flash", label: "GLM 5.3 Flash" },
    { id: "glm-5.4", label: "GLM 5.4" },
  ],
  qwen: [
    { id: "free/qwen4-35B-A3B", label: "Qwen4 35B A3B (free)", free: true },
    { id: "free/qwen-3.8-max", label: "Qwen 3.8 MAX (free)", free: true },
  ],
  mimo: [
    { id: "free/mimo-v2.6-flash", label: "MiMo V2.6 Flash (free)", free: true },
    { id: "free/mimo-v2.6-pro", label: "MiMo V2.6 Pro (free)", free: true },
    { id: "mimo-v2.6-flash", label: "MiMo V2.6 Flash" },
    { id: "mimo-v2.6-pro", label: "MiMo V2.6 Pro" },
  ],
  minimax: [
    { id: "free/minimax-m3.1-flash", label: "MiniMax M3.1 Flash (free)", free: true },
    { id: "free/minimax-m3", label: "MiniMax M3 (free)", free: true },
    { id: "minimax-m3.1-flash", label: "MiniMax M3.1 Flash" },
    { id: "minimax-m4", label: "MiniMax M4" },
  ],
  muse: [
    { id: "free/muse-spark-1.3", label: "Muse Spark 1.3 (free)", free: true },
    { id: "muse-spark-1.3", label: "Muse Spark 1.3" },
    { id: "muse-ember-1.1", label: "Muse Ember 1.1" },
    { id: "muse-wonder", label: "Muse Wonder" },
  ],
  tencent: [
    { id: "free/hy4-flash", label: "HY4 Flash (free)", free: true },
    { id: "free/hy4", label: "HY 4 (free)", free: true },
    { id: "hy4-preview", label: "Tencent HY4" },
  ],
  jev: [
    { id: "free/drex-v2.0", label: "Drex 2.0 (free)", free: true },
    { id: "free/jev-1.13", label: "Jev 1.13 (free)", free: true },
    { id: "drex-v2.0", label: "Drex 2.0" },
    { id: "jev-1.13", label: "Jev 1.13" },
  ],
  groq: [
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", free: true },
    { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant", free: true },
    { id: "deepseek-r1-distill-llama-70b", label: "DeepSeek R1 Distill 70B", free: true },
    { id: "mixtral-8x7b-32768", label: "Mixtral 8x7B", free: true },
    { id: "gemma2-9b-it", label: "Gemma2 9B", free: true },
  ],
  openrouter: [
    { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B Free", free: true },
    { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1 Free", free: true },
    { id: "deepseek/deepseek-chat:free", label: "DeepSeek Chat Free", free: true },
    { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B Free", free: true },
    { id: "mistralai/mistral-7b-instruct:free", label: "Mistral 7B Free", free: true },
  ],
  hub: [
    { id: "free/glm-5.3-flash", label: "GLM 5.3 Flash (free)", free: true },
    { id: "free/deepseek-v4.1-flash", label: "DeepSeek V4.1 (free)", free: true },
    { id: "free/qwen-3.8-max", label: "Qwen 3.8 MAX (free)", free: true },
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
  ],
};

export const APINEX_BASE =
  process.env.APINEX_BASE_URL || "https://api.apinex.bond/v1";

export function usesApinex(provider: AIProvider, model: string): boolean {
  if (provider === "apinex" || provider === "free") return true;
  if (model.startsWith("free/")) return true;
  const apinexProviders: AIProvider[] = [
    "gemini", "claude", "gpt", "deepseek", "grok", "kimi", "glm", "qwen",
    "mimo", "minimax", "muse", "tencent", "jev",
  ];
  if (
    apinexProviders.includes(provider) &&
    !model.includes("2.0-flash") &&
    !model.startsWith("gpt-4")
  ) {
    return true;
  }
  return false;
}

export function hubProviderName(provider: AIProvider, model: string): string {
  if (provider === "hub") {
    if (model.startsWith("claude")) return "claude";
    if (model.startsWith("gemini")) return "gemini";
    if (model.startsWith("gpt")) return "openai";
    if (model.startsWith("grok")) return "xai";
    if (model.startsWith("moonshot") || model.startsWith("kimi")) return "kimi";
    if (model.startsWith("qwen") || model.includes("qwen")) return "qwen";
    return "groq";
  }
  if (provider === "grok") return "xai";
  if (provider === "kimi") return "kimi";
  if (provider === "gpt") return "openai";
  if (provider === "qwen") return "qwen";
  return provider;
}

export function getProviderMeta(id: AIProvider): ProviderMeta {
  return PROVIDERS.find((p) => p.id === id) || PROVIDERS[0];
}
