package com.peakcut.android.domain.model

data class ClipCandidate(
    val id: String,
    val startMs: Long,
    val endMs: Long,
    val title: String,
    val hook: String? = null,
    val score: Float? = null,
    val transcript: String? = null
)
