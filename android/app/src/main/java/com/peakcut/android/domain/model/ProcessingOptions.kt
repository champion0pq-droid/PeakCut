package com.peakcut.android.domain.model

enum class OutputAspectRatio { VERTICAL_9_16, SQUARE_1_1, LANDSCAPE_16_9 }

data class ProcessingOptions(
    val language: String = "en",
    val aspectRatio: OutputAspectRatio = OutputAspectRatio.VERTICAL_9_16,
    val generateCaptions: Boolean = true,
    val generateHooks: Boolean = true,
    val maxClips: Int = 6,
    val minClipSeconds: Int = 15,
    val maxClipSeconds: Int = 60,
    val videoTitle: String = "",
    val channelName: String = "",
    val campaignFocus: String = "",
    val gameContext: String = "",
    val isLive: Boolean = false
)
