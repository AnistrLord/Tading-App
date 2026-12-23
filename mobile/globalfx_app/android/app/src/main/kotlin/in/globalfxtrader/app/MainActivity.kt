package `in`.globalfxtrader.app

import android.content.ContentValues
import android.media.MediaScannerConnection
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File
import java.io.FileOutputStream
import java.io.IOException

class MainActivity : FlutterActivity() {

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setMethodCallHandler { call, result ->
                if (call.method != "saveToDownloads") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val bytes = call.argument<ByteArray>("bytes")
                val filename = call.argument<String>("filename")
                if (bytes == null || filename.isNullOrBlank()) {
                    result.error("bad_args", "Missing file data", null)
                    return@setMethodCallHandler
                }
                try {
                    result.success(
                        saveToDownloads(bytes, filename, call.argument<String>("mime").orEmpty())
                    )
                } catch (e: Exception) {
                    result.error("save_failed", e.message, null)
                }
            }
    }

    private fun saveToDownloads(bytes: ByteArray, filename: String, mime: String): String {
        val type = mime.substringBefore(';').trim().ifEmpty { "application/octet-stream" }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, filename)
                put(MediaStore.Downloads.MIME_TYPE, type)
                put(MediaStore.Downloads.IS_PENDING, 1)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                ?: throw IOException("Could not create the download entry")
            contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                ?: throw IOException("Could not open the download for writing")
            values.clear()
            values.put(MediaStore.Downloads.IS_PENDING, 0)
            contentResolver.update(uri, values, null, null)
            return filename
        }

        val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        if (!dir.exists() && !dir.mkdirs()) throw IOException("Downloads folder unavailable")
        val stem = filename.substringBeforeLast('.', filename)
        val ext = filename.substringAfterLast('.', "")
        var target = File(dir, filename)
        var counter = 1
        while (target.exists()) {
            val next = if (ext.isEmpty()) "$stem ($counter)" else "$stem ($counter).$ext"
            target = File(dir, next)
            counter++
        }
        FileOutputStream(target).use { it.write(bytes) }
        MediaScannerConnection.scanFile(this, arrayOf(target.absolutePath), arrayOf(type), null)
        return target.name
    }

    private companion object {
        const val CHANNEL = "in.globalfxtrader.app/downloads"
    }
}
