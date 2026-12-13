package com.peakcut.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ContentCut
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import com.peakcut.android.ai.AiSettingsScreen
import com.peakcut.android.media.AudioExtractionRepository
import com.peakcut.android.media.VideoImportRepository
import com.peakcut.android.media.VideoSource

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(
                primary = Color(0xFFE5E5E5), secondary = Color(0xFFB7B7B7),
                background = Color(0xFF101010), surface = Color(0xFF1A1A1A)
            )) {
                Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    var screen by remember { mutableStateOf("home") }
                    if (screen == "ai") AiSettingsScreen { screen = "home" }
                    else PeakCutHome(onOpenAi = { screen = "ai" })
                }
            }
        }
    }
}

@Composable
private fun PeakCutHome(onOpenAi: () -> Unit) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var selectedVideo by remember { mutableStateOf<VideoSource?>(null) }
    var importError by remember { mutableStateOf<String?>(null) }
    var audioStatus by remember { mutableStateOf<String?>(null) }
    var isExtractingAudio by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            runCatching { VideoImportRepository.inspect(context, uri) }
                .onSuccess { selectedVideo = it; importError = null }
                .onFailure { importError = it.message ?: "Could not read this video." }
        }
    }
    Column(
        Modifier.fillMaxSize().background(Color(0xFF101010)).padding(horizontal = 20.dp, vertical = 24.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column {
                Text("PEAKCUT", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                Text("ANDROID • DEVELOPMENT BUILD", style = MaterialTheme.typography.labelSmall, color = Color.Gray)
            }
            TextButton(onClick = onOpenAi) { Icon(Icons.Outlined.Settings, contentDescription = "AI settings"); Text(" AI") }
        }
        Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Color(0xFF202020))) {
            Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Icon(Icons.Outlined.AutoAwesome, contentDescription = null, tint = Color.White)
                Text("Turn long videos into highlights", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text("Import a video to prepare an AI clipping project.", color = Color.LightGray)
                Button(onClick = { picker.launch(arrayOf("video/*")) }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Outlined.Add, contentDescription = null); Text("  Choose video")
                }
                selectedVideo?.let { video ->
                    HorizontalDivider(color = Color.DarkGray)
                    Text(video.displayName, color = Color(0xFFB9E6C9), fontWeight = FontWeight.SemiBold)
                    Text("${video.durationLabel}  •  ${video.resolutionLabel}", color = Color.LightGray, style = MaterialTheme.typography.bodySmall)
                    Text(video.sizeLabel, color = Color.Gray, style = MaterialTheme.typography.bodySmall)
                    Button(
                        onClick = {
                            scope.launch {
                                isExtractingAudio = true
                                audioStatus = "Decoding audio…"
                                runCatching { AudioExtractionRepository.extractToWav(context, video.uri) }
                                    .onSuccess { audioStatus = "ASR audio ready: ${it.name}" }
                                    .onFailure { audioStatus = it.message ?: "Audio extraction failed." }
                                isExtractingAudio = false
                            }
                        },
                        enabled = !isExtractingAudio,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (isExtractingAudio) "Preparing audio…" else "Prepare audio for transcription")
                    }
                    audioStatus?.let { Text(it, color = Color.LightGray, style = MaterialTheme.typography.bodySmall) }
                }
                importError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
            }
        }
        Text("WORKFLOW", style = MaterialTheme.typography.labelLarge, color = Color.Gray, fontWeight = FontWeight.Bold)
        WorkflowRow("01", "Import video", "Choose a local video")
        WorkflowRow("02", "AI analysis", "Find strong moments and hooks")
        WorkflowRow("03", "Review clips", "Adjust cuts and captions")
        WorkflowRow("04", "Export", "Render vertical 9:16 clips")
        Spacer(Modifier.weight(1f))
        OutlinedButton(onClick = onOpenAi, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Outlined.Settings, contentDescription = null); Text("  AI provider settings")
        }
        OutlinedButton(onClick = {}, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Outlined.ContentCut, contentDescription = null); Text("  Projects and processing queue")
        }
    }
}

@Composable
private fun WorkflowRow(number: String, title: String, detail: String) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        Text(number, color = Color.Gray, fontWeight = FontWeight.Bold)
        Column { Text(title, fontWeight = FontWeight.SemiBold); Text(detail, color = Color.Gray, style = MaterialTheme.typography.bodySmall) }
    }
}
