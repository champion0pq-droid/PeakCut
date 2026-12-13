package com.peakcut.android.ai

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

@Composable
fun AiSettingsScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val store = remember { AiSettingsStore(context) }
    val client = remember { AiProviderClient() }

    var providerId by remember { mutableStateOf(store.provider()) }
    var model by remember { mutableStateOf(store.model()) }
    var baseUrl by remember {
        mutableStateOf(store.baseUrl().ifBlank { AiProviders.byId(store.provider()).baseUrl })
    }
    var apiKey by remember { mutableStateOf(store.apiKey()) }
    var models by remember { mutableStateOf(emptyList<String>()) }
    var expanded by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var message by remember {
        mutableStateOf(
            if (store.hasKey()) "Credentials are encrypted on this device."
            else "Choose a provider and configure access."
        )
    }

    val scope = rememberCoroutineScope()
    val selected = AiProviders.byId(providerId)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(13.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text("AI PROVIDER SETTINGS")
            TextButton(onClick = onBack) { Text("Back") }
        }

        Text("Provider")
        OutlinedButton(
            onClick = { expanded = true },
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(selected.label)
        }

        DropdownMenu(
            expanded = expanded,
            onDismissRequest = { expanded = false }
        ) {
            AiProviders.all.forEach { item ->
                DropdownMenuItem(
                    text = { Text(item.label) },
                    onClick = {
                        providerId = item.id
                        baseUrl = item.baseUrl
                        model = ""
                        models = emptyList()
                        expanded = false
                    }
                )
            }
        }

        OutlinedTextField(
            value = baseUrl,
            onValueChange = { baseUrl = it },
            label = { Text("API base URL") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        OutlinedTextField(
            value = apiKey,
            onValueChange = { apiKey = it },
            label = { Text(if (selected.needsKey) "API key" else "API key (optional)") },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )
        OutlinedTextField(
            value = model,
            onValueChange = { model = it },
            label = { Text("Model ID") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )

        if (models.isNotEmpty()) {
            Text("Available models")
            models.take(80).forEach { id ->
                TextButton(onClick = { model = id }) { Text(id) }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedButton(
                enabled = !busy,
                onClick = {
                    busy = true
                    message = "Loading models…"
                    scope.launch {
                        try {
                            models = client.listModels(providerId, baseUrl, apiKey)
                            message = if (models.isEmpty()) {
                                "No models returned; enter a model ID manually."
                            } else {
                                "Loaded ${models.size} models."
                            }
                        } catch (e: Exception) {
                            message = e.message ?: "Could not load models."
                        } finally {
                            busy = false
                        }
                    }
                }
            ) {
                Text("Load models")
            }

            Button(
                enabled = !busy,
                onClick = {
                    busy = true
                    message = "Testing connection…"
                    scope.launch {
                        try {
                            client.test(providerId, model, baseUrl, apiKey)
                            store.save(providerId, model, baseUrl, apiKey)
                            message = "Connection successful. Settings saved securely."
                        } catch (e: Exception) {
                            message = e.message ?: "Connection failed."
                        } finally {
                            busy = false
                        }
                    }
                }
            ) {
                Text("Test & save")
            }
        }

        OutlinedButton(
            onClick = {
                store.removeKey()
                apiKey = ""
                message = "Saved API key removed from this device."
            }
        ) {
            Text("Remove saved key")
        }

        if (busy) CircularProgressIndicator()
        Text(message)
        Text(
            "API keys use encrypted storage backed by Android Keystore. Do not share credentials or screenshots containing them.",
            style = MaterialTheme.typography.bodySmall
        )
    }
}
