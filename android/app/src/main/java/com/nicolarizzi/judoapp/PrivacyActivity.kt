package com.nicolarizzi.judoapp

import android.os.Bundle
import android.webkit.WebView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/**
 * L'informativa che Health Connect apre dalle impostazioni dei permessi
 * (Android 13 e precedenti: ACTION_SHOW_PERMISSIONS_RATIONALE; Android 14+: VIEW_PERMISSION_USAGE).
 * Mostra lo stesso file dell'app web, src/assets/privacy.html.
 */
class PrivacyActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val web = WebView(this)
        setContentView(web)
        ViewCompat.setOnApplyWindowInsetsListener(web) { v, insets ->
            val barre = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(barre.left, 0, barre.right, barre.bottom)
            insets
        }
        web.loadUrl("file:///android_asset/public/assets/privacy.html")
    }
}
