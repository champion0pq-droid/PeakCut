package com.peakcut.android.media

import android.content.Context
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.net.Uri
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.ensureActive
import kotlin.coroutines.coroutineContext

/**
 * Decodes the selected video's audio track into a 16-bit PCM WAV file.
 * The WAV is an intermediate input for a speech-to-text engine; it is not a transcript.
 */
object AudioExtractionRepository {
    suspend fun extractToWav(context: Context, source: Uri): File = withContext(Dispatchers.IO) {
        val extractor = MediaExtractor()
        var decoder: MediaCodec? = null
        val rawFile = File.createTempFile("peakcut-audio-", ".pcm", context.cacheDir)
        val wavFile = File.createTempFile("peakcut-asr-", ".wav", context.cacheDir)
        var sampleRate = 0
        var channelCount = 0
        var pcmBytes = 0L
        var inputEos = false
        var outputEos = false
        var outputEncoding = android.media.AudioFormat.ENCODING_PCM_16BIT

        try {
            extractor.setDataSource(context, source, null)
            var audioTrack = -1
            var audioFormat: MediaFormat? = null
            for (index in 0 until extractor.trackCount) {
                val format = extractor.getTrackFormat(index)
                val mime = format.getString(MediaFormat.KEY_MIME) ?: continue
                if (mime.startsWith("audio/")) {
                    audioTrack = index
                    audioFormat = format
                    break
                }
            }
            check(audioTrack >= 0 && audioFormat != null) { "The selected video has no audio track." }
            extractor.selectTrack(audioTrack)
            val mime = audioFormat.getString(MediaFormat.KEY_MIME)
                ?: error("Unsupported audio format.")
            decoder = MediaCodec.createDecoderByType(mime)
            decoder.configure(audioFormat, null, null, 0)
            decoder.start()

            BufferedOutputStream(FileOutputStream(rawFile)).use { output ->
                val info = MediaCodec.BufferInfo()
                while (!outputEos) {
                    coroutineContext.ensureActive()
                    if (!inputEos) {
                        val inputIndex = decoder.dequeueInputBuffer(10_000)
                        if (inputIndex >= 0) {
                            val inputBuffer = decoder.getInputBuffer(inputIndex)
                                ?: error("Unable to access decoder input buffer.")
                            val sampleSize = extractor.readSampleData(inputBuffer, 0)
                            if (sampleSize < 0) {
                                decoder.queueInputBuffer(inputIndex, 0, 0, 0L, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                                inputEos = true
                            } else {
                                decoder.queueInputBuffer(
                                    inputIndex, 0, sampleSize, extractor.sampleTime,
                                    0
                                )
                                extractor.advance()
                            }
                        }
                    }

                    when (val outputIndex = decoder.dequeueOutputBuffer(info, 10_000)) {
                        MediaCodec.INFO_TRY_AGAIN_LATER -> Unit
                        MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> {
                            val decodedFormat = decoder.outputFormat
                            sampleRate = decodedFormat.getInteger(MediaFormat.KEY_SAMPLE_RATE)
                            channelCount = decodedFormat.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
                            if (decodedFormat.containsKey(MediaFormat.KEY_PCM_ENCODING)) {
                                outputEncoding = decodedFormat.getInteger(MediaFormat.KEY_PCM_ENCODING)
                            }
                        }
                        else -> if (outputIndex >= 0) {
                            val buffer = decoder.getOutputBuffer(outputIndex)
                            if (buffer != null && info.size > 0 &&
                                info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0
                            ) {
                                buffer.position(info.offset)
                                buffer.limit(info.offset + info.size)
                                val pcm = ByteArray(info.size)
                                buffer.get(pcm)
                                when (outputEncoding) {
                                    android.media.AudioFormat.ENCODING_PCM_FLOAT -> {
                                        val floats = ByteBuffer.wrap(pcm).order(ByteOrder.nativeOrder()).asFloatBuffer()
                                        val converted = ByteBuffer.allocate(floats.remaining() * 2).order(ByteOrder.LITTLE_ENDIAN)
                                        while (floats.hasRemaining()) {
                                            val value = floats.get().coerceIn(-1f, 1f)
                                            converted.putShort((value * 32767f).toInt().toShort())
                                        }
                                        output.write(converted.array())
                                        pcmBytes += converted.capacity()
                                    }
                                    android.media.AudioFormat.ENCODING_PCM_8BIT -> {
                                        val converted = ByteArray(pcm.size * 2)
                                        for (i in pcm.indices) {
                                            val signed = (pcm[i].toInt() and 0xff) - 128
                                            val sample = (signed shl 8).toShort()
                                            converted[i * 2] = sample.toByte()
                                            converted[i * 2 + 1] = (sample.toInt() shr 8).toByte()
                                        }
                                        output.write(converted)
                                        pcmBytes += converted.size
                                    }
                                    android.media.AudioFormat.ENCODING_PCM_16BIT -> {
                                        output.write(pcm)
                                        pcmBytes += pcm.size
                                    }
                                    else -> error("Unsupported decoder PCM encoding: $outputEncoding")
                                }
                            }
                            outputEos = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
                            decoder.releaseOutputBuffer(outputIndex, false)
                        }
                    }
                }
            }

            check(sampleRate > 0 && channelCount > 0 && pcmBytes > 0) {
                "Audio decoding produced no usable PCM samples."
            }
            check(pcmBytes <= 0xFFFF_FFFFL - 36L) {
                "Decoded audio is too large for a standard WAV file."
            }
            writeWavHeader(wavFile, pcmBytes, sampleRate, channelCount)
            rawFile.inputStream().use { input ->
                FileOutputStream(wavFile, true).use { output -> input.copyTo(output) }
            }
            wavFile
        } catch (error: Throwable) {
            wavFile.delete()
            throw error
        } finally {
            runCatching { decoder?.stop() }
            runCatching { decoder?.release() }
            extractor.release()
            rawFile.delete()
        }
    }

    private fun writeWavHeader(file: File, dataSize: Long, sampleRate: Int, channels: Int) {
        val byteRate = sampleRate * channels * 2
        RandomAccessFile(file, "rw").use { raf ->
            raf.setLength(0)
            raf.writeBytes("RIFF")
            raf.writeIntLE((36L + dataSize).toInt())
            raf.writeBytes("WAVE")
            raf.writeBytes("fmt ")
            raf.writeIntLE(16)
            raf.writeShortLE(1)
            raf.writeShortLE(channels)
            raf.writeIntLE(sampleRate)
            raf.writeIntLE(byteRate)
            raf.writeShortLE(channels * 2)
            raf.writeShortLE(16)
            raf.writeBytes("data")
            raf.writeIntLE(dataSize.toInt())
        }
    }

    private fun RandomAccessFile.writeIntLE(value: Int) {
        write(value and 0xff)
        write((value ushr 8) and 0xff)
        write((value ushr 16) and 0xff)
        write((value ushr 24) and 0xff)
    }

    private fun RandomAccessFile.writeShortLE(value: Int) {
        write(value and 0xff)
        write((value ushr 8) and 0xff)
    }
}
