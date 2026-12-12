package com.nicolarizzi.judoapp

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId
import kotlin.math.roundToInt

/**
 * Collegamento con Health Connect, usato da src/app/core/services/salute.gateway.ts.
 * Scrive gli allenamenti del diario come sessioni di arti marziali e legge quelle
 * registrate da altre app (orologio), con frequenza cardiaca e calorie.
 */
@CapacitorPlugin(name = "HealthConnect")
class HealthConnectPlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val contratto = PermissionController.createRequestPermissionResultContract()

    private val permessiRichiesti = setOf(
        HealthPermission.getWritePermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
    )

    private fun client() = HealthConnectClient.getOrCreate(context)

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }

    /** Esegue in una coroutine e trasforma ogni errore in un rifiuto della promise JS. */
    private fun esegui(call: PluginCall, blocco: suspend () -> Unit) {
        scope.launch {
            try {
                blocco()
            } catch (e: Exception) {
                call.reject(e.message ?: e.javaClass.simpleName, e)
            }
        }
    }

    private fun tempo(call: PluginCall, nome: String): Instant {
        if (!call.data.has(nome)) throw IllegalArgumentException("Manca $nome")
        return Instant.ofEpochMilli(call.data.getDouble(nome).toLong())
    }

    @PluginMethod
    fun disponibilita(call: PluginCall) {
        val stato = when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> "disponibile"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "da-installare"
            else -> "non-supportata"
        }
        call.resolve(JSObject().put("stato", stato))
    }

    @PluginMethod
    fun permessi(call: PluginCall) = esegui(call) {
        call.resolve(concessi())
    }

    @PluginMethod
    fun richiediPermessi(call: PluginCall) {
        try {
            startActivityForResult(call, contratto.createIntent(context, permessiRichiesti), "permessiRisultato")
        } catch (e: Exception) {
            call.reject(e.message ?: "Impossibile chiedere i permessi", e)
        }
    }

    @ActivityCallback
    private fun permessiRisultato(call: PluginCall?, @Suppress("UNUSED_PARAMETER") result: ActivityResult) {
        if (call == null) return
        // Rileggiamo i permessi concessi: comprende anche quelli dati in passato.
        esegui(call) { call.resolve(concessi()) }
    }

    private suspend fun concessi(): JSObject {
        val lista = JSArray()
        client().permissionController.getGrantedPermissions().forEach { lista.put(it) }
        return JSObject().put("concessi", lista)
    }

    @PluginMethod
    fun installa(call: PluginCall) {
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setPackage("com.android.vending")
            data = Uri.parse("market://details?id=$PACCHETTO_HC&url=healthconnect%3A%2F%2Fonboarding")
            putExtra("overlay", true)
            putExtra("callerId", context.packageName)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        try {
            context.startActivity(intent)
        } catch (e: ActivityNotFoundException) {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$PACCHETTO_HC"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }
        call.resolve()
    }

    @PluginMethod
    fun scrivi(call: PluginCall) = esegui(call) {
        val inizio = tempo(call, "inizio")
        val fine = tempo(call, "fine")
        val zona = ZoneId.systemDefault().rules
        val sessione = ExerciseSessionRecord(
            startTime = inizio,
            startZoneOffset = zona.getOffset(inizio),
            endTime = fine,
            endZoneOffset = zona.getOffset(fine),
            metadata = Metadata.manualEntry(),
            exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS,
            title = call.getString("titolo"),
            notes = call.getString("note")?.takeIf { it.isNotBlank() },
        )
        val id = client().insertRecords(listOf(sessione)).recordIdsList.first()
        call.resolve(JSObject().put("id", id))
    }

    @PluginMethod
    fun cancella(call: PluginCall) = esegui(call) {
        val id = call.getString("id") ?: throw IllegalArgumentException("Manca id")
        client().deleteRecords(ExerciseSessionRecord::class, recordIdsList = listOf(id), clientRecordIdsList = emptyList())
        call.resolve()
    }

    @PluginMethod
    fun leggiSessioni(call: PluginCall) = esegui(call) {
        val filtro = TimeRangeFilter.between(tempo(call, "da"), tempo(call, "a"))
        val sessioni = JSArray()
        var pagina: String? = null
        var giri = 0
        do {
            val risposta = client().readRecords(
                ReadRecordsRequest(ExerciseSessionRecord::class, timeRangeFilter = filtro, pageToken = pagina)
            )
            for (r in risposta.records) {
                if (r.metadata.dataOrigin.packageName == context.packageName) continue
                val tipo = when (r.exerciseType) {
                    ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS -> "arti-marziali"
                    ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT -> "altro"
                    else -> continue
                }
                sessioni.put(JSObject().apply {
                    put("id", r.metadata.id)
                    put("inizio", r.startTime.toEpochMilli())
                    put("fine", r.endTime.toEpochMilli())
                    r.title?.let { put("titolo", it) }
                    r.notes?.let { put("note", it) }
                    put("tipo", tipo)
                })
            }
            pagina = risposta.pageToken
        } while (pagina != null && ++giri < 10)
        call.resolve(JSObject().put("sessioni", sessioni))
    }

    @PluginMethod
    fun datiSalute(call: PluginCall) = esegui(call) {
        val concessi = client().permissionController.getGrantedPermissions()
        val frequenza = HealthPermission.getReadPermission(HeartRateRecord::class) in concessi
        val calorie = HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class) in concessi
        val metriche = buildSet {
            if (frequenza) { add(HeartRateRecord.BPM_AVG); add(HeartRateRecord.BPM_MAX) }
            if (calorie) add(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
        }
        val risultato = JSObject()
        if (metriche.isNotEmpty()) {
            val dati = client().aggregate(
                AggregateRequest(metriche, TimeRangeFilter.between(tempo(call, "inizio"), tempo(call, "fine")))
            )
            if (frequenza) {
                dati[HeartRateRecord.BPM_AVG]?.let { risultato.put("fcMedia", it) }
                dati[HeartRateRecord.BPM_MAX]?.let { risultato.put("fcMax", it) }
            }
            if (calorie) {
                dati[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.let { risultato.put("calorie", it.inKilocalories.roundToInt()) }
            }
        }
        call.resolve(risultato)
    }

    private companion object {
        const val PACCHETTO_HC = "com.google.android.apps.healthdata"
    }
}
