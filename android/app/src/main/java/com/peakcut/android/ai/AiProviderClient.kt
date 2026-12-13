package com.peakcut.android.ai
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class AiProviderClient {
 private val http=OkHttpClient.Builder().callTimeout(35,TimeUnit.SECONDS).connectTimeout(15,TimeUnit.SECONDS).build()
 suspend fun listModels(providerId:String,baseUrl:String,apiKey:String):List<String> = withContext(Dispatchers.IO) {
  val p=AiProviders.byId(providerId); val base=baseUrl.trim().trimEnd('/').ifBlank{p.baseUrl}
  require(base.startsWith("https://") || providerId in setOf("ollama","lmstudio","custom")){"Use HTTPS for remote AI services."}
  val url=when(providerId){"gemini"->base;"anthropic"->"$base/models?limit=200";else->"$base/models"}
  val b=Request.Builder().url(url).get()
  when(providerId) {
   "gemini"->{if(apiKey.isNotBlank()) b.header("x-goog-api-key",apiKey)}
   "anthropic"->{if(apiKey.isNotBlank()) b.header("x-api-key",apiKey);b.header("anthropic-version","2023-06-01")}
   else->{if(apiKey.isNotBlank()) b.header("Authorization","Bearer $apiKey")}
  }
  http.newCall(b.build()).execute().use { res->
   val body=res.body?.string().orEmpty();if(!res.isSuccessful) error(httpError(res.code,body))
   val root=JSONObject(body);val rows=if(providerId=="gemini") root.optJSONArray("models") else root.optJSONArray("data")
   buildList {
    if(rows!=null) for(i in 0 until rows.length()) {
     val row=rows.optJSONObject(i)?:continue
     val raw=if(providerId=="gemini") row.optString("name") else row.optString("id")
     val id=raw.substringAfterLast('/').trim()
     val methods=row.optJSONArray("supportedGenerationMethods")?.toString().orEmpty()
     if(id.isNotBlank() && isTextModel(id) && (providerId!="gemini" || methods.contains("generateContent"))) add(id)
    }
   }.distinct().sorted()
  }
 }
 suspend fun test(providerId:String,model:String,baseUrl:String,apiKey:String):String=withContext(Dispatchers.IO) {
  require(model.isNotBlank()){"Choose a model first."}
  val p=AiProviders.byId(providerId);val base=baseUrl.trim().trimEnd('/').ifBlank{p.baseUrl}
  val request=when(providerId) {
   "gemini"->{
    val content=JSONObject().put("parts",JSONArray().put(JSONObject().put("text","Reply with the single word OK.")))
    val body=JSONObject().put("contents",JSONArray().put(JSONObject().put("parts",content.getJSONArray("parts"))))
    Request.Builder().url("$base/${model.removePrefix("models/")}:generateContent").header("x-goog-api-key",apiKey).post(body.toString().toRequestBody(JSON)).build()
   }
   "anthropic"->{
    val body=JSONObject().put("model",model).put("max_tokens",16).put("messages",JSONArray().put(JSONObject().put("role","user").put("content","Reply with the single word OK.")))
    Request.Builder().url("$base/messages").header("x-api-key",apiKey).header("anthropic-version","2023-06-01").post(body.toString().toRequestBody(JSON)).build()
   }
   else->{
    val body=JSONObject().put("model",model).put("stream",false).put("messages",JSONArray().put(JSONObject().put("role","user").put("content","Reply with the single word OK.")))
    val b=Request.Builder().url("$base/chat/completions").post(body.toString().toRequestBody(JSON))
    if(apiKey.isNotBlank()) b.header("Authorization","Bearer $apiKey")
    b.build()
   }
  }
  http.newCall(request).execute().use{res->val body=res.body?.string().orEmpty();if(!res.isSuccessful) error(httpError(res.code,body));"Connection successful • $model"}
 }
 private fun isTextModel(id:String):Boolean {
  val v=id.lowercase()
  return listOf("whisper","tts","transcribe","speech","audio","realtime","dall-e","image","imagen","veo-","embed","moderation","guard","rerank").none(v::contains)
 }
 private fun httpError(code:Int,body:String):String="HTTP $code: "+body.take(220).replace(Regex("(?i)(api[_ -]?key|authorization)\\s*[:=]\\s*[^,}\\s]+"),"<redacted>")
 companion object {private val JSON="application/json; charset=utf-8".toMediaType()}
}
