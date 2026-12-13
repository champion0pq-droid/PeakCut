package com.peakcut.android.media

import android.content.Context
import android.content.Intent
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.provider.OpenableColumns
import java.util.Locale

data class VideoSource(
    val uri: Uri,
    val displayName: String,
    val mimeType: String?,
    val sizeBytes: Long?,
    val durationMs: Long,
    val width: Int,
    val height: Int
) {
    val durationLabel: String
        get() {
            val totalSeconds = durationMs / 1000
            val hours = totalSeconds / 3600
            val minutes = (totalSeconds % 3600) / 60
            val seconds = totalSeconds % 60
            return if (hours > 0) String.format(Locale.US, "%d:%02d:%02d", hours, minutes, seconds)
            else String.format(Locale.US, "%d:%02d", minutes, seconds)
        }
    val resolutionLabel: String
        get() = if (width > 0 && height > 0) "${width}×${height}" else "Resolution unavailable"
    val sizeLabel: String
        get() = sizeBytes?.let {
            if (it >= 1024L * 1024L) String.format(Locale.US, "%.1f MB", it / (1024.0 * 1024.0))
            else String.format(Locale.US, "%.0f KB", it / 1024.0)
        } ?: "File size unavailable"
}

object VideoImportRepository {
    fun inspect(context: Context, uri: Uri): VideoSource {
        try {
            context.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (_: SecurityException) {
            // Some document providers grant temporary access only.
        } catch (_: IllegalArgumentException) {
            // The provider did not offer a persistable grant.
        }

        var name = "Selected video"
        var size: Long? = null
        val mime = context.contentResolver.getType(uri)
        context.contentResolver.query(
            uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                val nameColumn = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeColumn = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (nameColumn >= 0) name = cursor.getString(nameColumn) ?: name
                if (sizeColumn >= 0 && !cursor.isNull(sizeColumn)) size = cursor.getLong(sizeColumn)
            }
        }

        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(context, uri)
            val duration = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
            val width = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
            val height = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
            return VideoSource(uri, name, mime, size, duration, width, height)
        } finally {
            retriever.release()
        }
    }
}
