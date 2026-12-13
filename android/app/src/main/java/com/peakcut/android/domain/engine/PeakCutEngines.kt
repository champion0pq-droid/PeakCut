package com.peakcut.android.domain.engine

import android.net.Uri
import com.peakcut.android.domain.model.ClipCandidate
import com.peakcut.android.domain.model.ProcessingOptions

/**
 * Platform-independent contracts. Implementations will be Android-native and tested
 * against the behavior of the original Python pipeline before replacing any feature.
 */
interface ClipAnalysisEngine {
    suspend fun findHighlights(
        source: Uri,
        transcript: String,
        options: ProcessingOptions
    ): List<ClipCandidate>
}

interface SpeechToTextEngine {
    suspend fun transcribe(source: Uri, language: String): String
}

interface ClipRenderingEngine {
    suspend fun render(
        source: Uri,
        clip: ClipCandidate,
        options: ProcessingOptions
    ): Uri
}
