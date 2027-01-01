package expo.modules.pagescanner

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.IntentSender
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts.StartIntentSenderForResult
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.tasks.Task
import com.google.mlkit.common.MlKitException
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext

/** Opens Google's document scanner and saves the pages it returns in the app's private storage. */
class PageScannerModule : Module() {
  private val contract = ScanContract()
  private lateinit var launcher: AppContextActivityResultLauncher<String, ScanOutcome>

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  // BASE, never FULL: FULL removes "stains", and the small marks of a page are the lesson.
  private val scanner by lazy {
    GmsDocumentScanning.getClient(
      GmsDocumentScannerOptions.Builder()
        .setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_BASE)
        .setGalleryImportAllowed(false)
        .setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG)
        .build()
    )
  }

  override fun definition() = ModuleDefinition {
    Name("PageScanner")

    RegisterActivityContracts {
      launcher = registerForActivityResult(contract)
    }

    // "ready", "not-downloaded" or "no-play-services"
    AsyncFunction("status") Coroutine { ->
      if (!hasPlayServices()) {
        "no-play-services"
      } else {
        val answer = coded { ModuleInstall.getClient(context).areModulesAvailable(scanner).result() }
        if (answer.areModulesAvailable()) "ready" else "not-downloaded"
      }
    }

    AsyncFunction("scan") Coroutine { maxSide: Int, quality: Int ->
      if (!hasPlayServices()) {
        throw CodedException("ERR_SCANNER_NO_PLAY_SERVICES", "Google Play services is missing or disabled", null)
      }
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val outcome = coded {
        withContext(Dispatchers.Main) {
          contract.sender = scanner.getStartScanIntent(activity).result()
          launcher.launch("scan")
        }
      }
      when (outcome) {
        is ScanOutcome.Cancelled -> mapOf("status" to "cancelled")
        is ScanOutcome.Failed -> throw CodedException("ERR_SCANNER_FAILED", outcome.reason, null)
        is ScanOutcome.Scanned -> {
          val directory = File(context.filesDir, "pages")
          val pages = coded {
            withContext(Dispatchers.IO) {
              outcome.pages.map { PageFile.save(context, it, directory, maxSide, quality).toMap() }
            }
          }
          mapOf("status" to "saved", "pages" to pages)
        }
      }
    }
  }

  private fun hasPlayServices() =
    GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context) == ConnectionResult.SUCCESS
}

private sealed interface ScanOutcome {
  data object Cancelled : ScanOutcome
  data class Failed(val reason: String) : ScanOutcome
  data class Scanned(val pages: List<android.net.Uri>) : ScanOutcome
}

private class ScanContract : AppContextActivityResultContract<String, ScanOutcome> {
  // Expo only passes Serializable input to a contract, and an IntentSender is not.
  var sender: IntentSender? = null

  override fun createIntent(context: Context, input: String): Intent =
    Intent(StartIntentSenderForResult.ACTION_INTENT_SENDER_REQUEST).putExtra(
      StartIntentSenderForResult.EXTRA_INTENT_SENDER_REQUEST,
      IntentSenderRequest.Builder(requireNotNull(sender)).build()
    )

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): ScanOutcome {
    sender = null
    if (intent?.hasExtra(StartIntentSenderForResult.EXTRA_SEND_INTENT_EXCEPTION) == true) {
      return ScanOutcome.Failed("The scanner could not be opened")
    }
    if (resultCode != Activity.RESULT_OK) return ScanOutcome.Cancelled
    val pages = GmsDocumentScanningResult.fromActivityResultIntent(intent)?.pages.orEmpty()
    return if (pages.isEmpty()) {
      ScanOutcome.Failed("The scanner returned no pages")
    } else {
      ScanOutcome.Scanned(pages.map { it.imageUri })
    }
  }
}

private suspend fun <T> Task<T>.result(): T = suspendCancellableCoroutine { continuation ->
  addOnSuccessListener { continuation.resume(it) }
  addOnFailureListener { continuation.resumeWithException(it) }
  addOnCanceledListener { continuation.cancel() }
}

/** Gives every failure a code that the screens can turn into an Arabic message. */
private suspend fun <T> coded(block: suspend () -> T): T = try {
  block()
} catch (error: CancellationException) {
  throw error
} catch (error: CodedException) {
  throw error
} catch (error: MlKitException) {
  val code = when (error.errorCode) {
    MlKitException.UNAVAILABLE -> "ERR_SCANNER_NOT_DOWNLOADED"
    MlKitException.UNSUPPORTED -> "ERR_SCANNER_UNSUPPORTED"
    else -> "ERR_SCANNER_FAILED"
  }
  throw CodedException(code, error.message, error)
} catch (error: Exception) {
  throw CodedException("ERR_SCANNER_FAILED", error.message, error)
}
