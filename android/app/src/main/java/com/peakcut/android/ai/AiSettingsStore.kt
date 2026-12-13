package com.peakcut.android.ai
import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
class AiSettingsStore(context:Context) {
 private val prefs=EncryptedSharedPreferences.create(context,"peakcut_ai_secure",
  MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build(),
  EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
  EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM)
 fun provider()=prefs.getString("provider","gemini")?:"gemini"
 fun model()=prefs.getString("model","")?:""
 fun baseUrl()=prefs.getString("base_url","")?:""
 fun hasKey()=!prefs.getString("api_key","").isNullOrBlank()
 fun apiKey()=prefs.getString("api_key","")?:""
 fun save(provider:String,model:String,baseUrl:String,apiKey:String?) {
  val edit=prefs.edit().putString("provider",provider).putString("model",model.trim()).putString("base_url",baseUrl.trim().trimEnd('/'))
  if(apiKey!=null) edit.putString("api_key",apiKey.trim())
  edit.apply()
 }
 fun removeKey(){prefs.edit().remove("api_key").apply()}
}
