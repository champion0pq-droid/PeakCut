package com.peakcut.android.domain.model

data class ClipCandidate(
    val id: String,
    val startMs: Long,
    val endMs: Long,
    val title: String,
    val hook: String? = null,
    val score: Float? = null,
    val transcript: String? = null,
    val category: String = "other",
    val description: String = "",
    val hashtags: List<String> = emptyList(),
    val highlightWords: List<String> = emptyList(),
    val reason: String = ""
)
