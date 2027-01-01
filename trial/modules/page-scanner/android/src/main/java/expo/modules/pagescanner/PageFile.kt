package expo.modules.pagescanner

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.io.InputStream
import java.util.UUID
import kotlin.math.max

/** One saved page: a colour JPEG, shrunk but not filtered. */
internal class PageFile(private val file: File, private val width: Int, private val height: Int) {
  fun toMap() = mapOf(
    "fileName" to file.name,
    "uri" to Uri.fromFile(file).toString(),
    "bytes" to file.length().toDouble(),
    "width" to width,
    "height" to height
  )

  companion object {
    fun save(context: Context, source: Uri, directory: File, maxSide: Int, quality: Int): PageFile {
      val page = decode(context, source, maxSide)
      if (!directory.isDirectory && !directory.mkdirs()) throw IOException("Cannot create the pages folder")
      val target = File(directory, "${UUID.randomUUID()}.jpg")
      val temporary = File(directory, "${target.name}.tmp")
      try {
        FileOutputStream(temporary).use { output ->
          if (!page.compress(Bitmap.CompressFormat.JPEG, quality, output)) throw IOException("Cannot write the page")
          output.fd.sync()
        }
        if (!temporary.renameTo(target)) throw IOException("Cannot rename the page")
      } finally {
        temporary.delete()
      }
      // The scanner leaves its full-size copy in our cache. It is a child's page, so it does not stay there.
      if (source.scheme == "file") source.path?.let { File(it).delete() }
      return PageFile(target, page.width, page.height).also { page.recycle() }
    }

    private fun decode(context: Context, source: Uri, maxSide: Int): Bitmap {
      fun <T> read(block: (InputStream) -> T): T =
        (context.contentResolver.openInputStream(source) ?: throw IOException("Cannot open the page")).use(block)

      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      read { BitmapFactory.decodeStream(it, null, bounds) }
      val longSide = max(bounds.outWidth, bounds.outHeight)
      if (longSide <= 0) throw IOException("The page is not an image")

      val options = BitmapFactory.Options().apply {
        inSampleSize = 1
        while (longSide / (inSampleSize * 2) >= maxSide) inSampleSize *= 2
      }
      val decoded = read { BitmapFactory.decodeStream(it, null, options) } ?: throw IOException("The page is not an image")

      val degrees = when (read { ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, 0) }) {
        ExifInterface.ORIENTATION_ROTATE_90 -> 90f
        ExifInterface.ORIENTATION_ROTATE_180 -> 180f
        ExifInterface.ORIENTATION_ROTATE_270 -> 270f
        else -> 0f
      }
      val scale = minOf(1f, maxSide.toFloat() / max(decoded.width, decoded.height))
      if (scale == 1f && degrees == 0f) return decoded
      val matrix = Matrix().apply {
        postScale(scale, scale)
        postRotate(degrees)
      }
      val page = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
      if (page !== decoded) decoded.recycle()
      return page
    }
  }
}
