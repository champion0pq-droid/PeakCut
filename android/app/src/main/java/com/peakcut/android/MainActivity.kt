package com.peakcut.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.ContentCut
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val colors = darkColorScheme(
                primary = Color(0xFFE5E5E5),
                secondary = Color(0xFFB7B7B7),
                background = Color(0xFF101010),
                surface = Color(0xFF1A1A1A)
            )
            MaterialTheme(colorScheme = colors) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    PeakCutHome()
                }
            }
        }
    }
}

@Composable
private fun PeakCutHome() {
    var selectedVideo by remember { mutableStateOf<String?>(null) }
    val videoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        selectedVideo = uri?.toString()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF101010))
            .padding(horizontal = 20.dp, vertical = 24.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("PEAKCUT", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Black)
                Text("ANDROID • DEVELOPMENT BUILD", style = MaterialTheme.typography.labelSmall, color = Color.Gray)
            }
            Icon(Icons.Outlined.Settings, contentDescription = "Settings", tint = Color.LightGray)
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(22.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF202020))
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Icon(Icons.Outlined.AutoAwesome, contentDescription = null, tint = Color.White)
                Text("Turn long videos into highlights", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text(
                    "Import a video to prepare an AI clipping project. Analysis and rendering engines are being ported.",
                    color = Color.LightGray,
                    style = MaterialTheme.typography.bodyMedium
                )
                Button(
                    onClick = { videoPicker.launch(arrayOf("video/*")) },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.Add, contentDescription = null)
                    Text("  Choose video")
                }
                if (selectedVideo != null) {
                    Text("Video selected", color = Color(0xFFB9E6C9), style = MaterialTheme.typography.labelMedium)
                }
            }
        }

        Text("WORKFLOW", style = MaterialTheme.typography.labelLarge, color = Color.Gray, fontWeight = FontWeight.Bold)
        WorkflowRow("01", "Import video", "Choose a local video")
        WorkflowRow("02", "AI analysis", "Find strong moments and hooks")
        WorkflowRow("03", "Review clips", "Adjust cuts and captions")
        WorkflowRow("04", "Export", "Render vertical 9:16 clips")

        Spacer(modifier = Modifier.weight(1f))
        OutlinedButton(onClick = { }, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Outlined.ContentCut, contentDescription = null)
            Text("  Projects and processing queue")
        }
    }
}

@Composable
private fun WorkflowRow(number: String, title: String, detail: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(number, color = Color.Gray, fontWeight = FontWeight.Bold)
        Column {
            Text(title, fontWeight = FontWeight.SemiBold)
            Text(detail, color = Color.Gray, style = MaterialTheme.typography.bodySmall)
        }
    }
}
