export type AIProvider =
  | "hub"
  | "gemini"
  | "groq"
  | "claude"
  | "openai"
  | "openrouter"
  | "huggingface"
  | "xai"
  | "kimi";

export type ModelOption = { id: string; label: string };

export const PROVIDERS: { id: AIProvider; label: string }[] = [
  { id: "hub", label: "API Hub (all)" },
  { id: "gemini", label: "Google Gemini" },
  { id: "groq", label: "Groq" },
  { id: "claude", label: "Anthropic Claude" },
  { id: "openai", label: "OpenAI" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "huggingface", label: "Hugging Face" },
  { id: "xai", label: "Grok (xAI)" },
  { id: "kimi", label: "Kimi" },
];

export const MODELS: Record<AIProvider, ModelOption[]> = {
  hub: [
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
    { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite" },
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
    { id: "gpt-4o-mini", label: "GPT-4o Mini" },
  ],
  gemini: [
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash (free)" },
    { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite (free)" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite (free)" },
    { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite (free)" },
    { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
    { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen (free)" },
  ],
  groq: [
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
    { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant" },
    { id: "deepseek-r1-distill-llama-70b", label: "DeepSeek R1 Distill 70B" },
    { id: "mixtral-8x7b-32768", label: "Mixtral 8x7B" },
    { id: "gemma2-9b-it", label: "Gemma2 9B" },
  ],
  claude: [
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
    { id: "claude-3-opus-20240229", label: "Claude 3 Opus" },
    { id: "claude-3-haiku-20240307", label: "Claude 3 Haiku" },
  ],
  openai: [
    { id: "gpt-4o-mini", label: "GPT-4o Mini" },
    { id: "gpt-4o", label: "GPT-4o" },
  ],
  openrouter: [
    { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B Free" },
    { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1 Free" },
    { id: "deepseek/deepseek-chat:free", label: "DeepSeek Chat Free" },
    { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B Free" },
    { id: "mistralai/mistral-7b-instruct:free", label: "Mistral 7B Free" },
  ],
  huggingface: [
    { id: "meta-llama/Llama-3.2-3B-Instruct", label: "Llama 3.2 3B" },
    { id: "mistralai/Mistral-7B-Instruct-v0.3", label: "Mistral 7B v0.3" },
    { id: "Qwen/Qwen2.5-72B-Instruct", label: "Qwen 2.5 72B" },
    { id: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B", label: "DeepSeek R1 Qwen 32B" },
  ],
  xai: [
    { id: "grok-2-latest", label: "Grok 2 Latest" },
    { id: "grok-beta", label: "Grok Beta" },
  ],
  kimi: [
    { id: "moonshot-v1-8k", label: "Moonshot 8k" },
    { id: "moonshot-v1-32k", label: "Moonshot 32k" },
  ],
};

export function hubProviderName(provider: AIProvider, model: string): string {
  if (provider === "hub") {
    if (model.startsWith("claude")) return "claude";
    if (model.startsWith("gemini")) return "gemini";
    if (model.startsWith("gpt")) return "openai";
    if (model.startsWith("grok")) return "xai";
    if (model.startsWith("moonshot")) return "kimi";
    return "groq";
  }
  if (provider === "xai") return "xai";
  if (provider === "kimi") return "kimi";
  return provider;
}
