package com.peakcut.android.ai

data class AiProvider(val id:String,val label:String,val baseUrl:String,val needsKey:Boolean=true,val keyUrl:String="")
object AiProviders {
 val all=listOf(
 AiProvider("gemini","Google Gemini","https://generativelanguage.googleapis.com/v1beta/models",keyUrl="https://aistudio.google.com/apikey"),
 AiProvider("openai","OpenAI","https://api.openai.com/v1",keyUrl="https://platform.openai.com/api-keys"),
 AiProvider("xai","Grok (xAI)","https://api.x.ai/v1",keyUrl="https://console.x.ai"),
 AiProvider("groq","Groq","https://api.groq.com/openai/v1",keyUrl="https://console.groq.com/keys"),
 AiProvider("openrouter","OpenRouter","https://openrouter.ai/api/v1",keyUrl="https://openrouter.ai/keys"),
 AiProvider("anthropic","Anthropic Claude","https://api.anthropic.com/v1",keyUrl="https://console.anthropic.com"),
 AiProvider("deepseek","DeepSeek","https://api.deepseek.com/v1",keyUrl="https://platform.deepseek.com/api_keys"),
 AiProvider("mistral","Mistral","https://api.mistral.ai/v1",keyUrl="https://console.mistral.ai/api-keys"),
 AiProvider("together","Together AI","https://api.together.xyz/v1",keyUrl="https://api.together.ai/settings/api-keys"),
 AiProvider("fireworks","Fireworks AI","https://api.fireworks.ai/inference/v1",keyUrl="https://fireworks.ai/account/api-keys"),
 AiProvider("cerebras","Cerebras","https://api.cerebras.ai/v1",keyUrl="https://cloud.cerebras.ai"),
 AiProvider("nvidia","NVIDIA NIM","https://integrate.api.nvidia.com/v1",keyUrl="https://build.nvidia.com"),
 AiProvider("moonshot","Moonshot / Kimi","https://api.moonshot.ai/v1",keyUrl="https://platform.moonshot.ai/console/api-keys"),
 AiProvider("qwen","Qwen / Alibaba","https://dashscope-intl.aliyuncs.com/compatible-mode/v1",keyUrl="https://bailian.console.alibabacloud.com"),
 AiProvider("ollama","Ollama (local / LAN)","http://127.0.0.1:11434/v1",false),
 AiProvider("lmstudio","LM Studio (local / LAN)","http://127.0.0.1:1234/v1",false),
 AiProvider("custom","Custom OpenAI-compatible","",false))
 fun byId(id:String)=all.firstOrNull{it.id==id}?:all.first()
}
