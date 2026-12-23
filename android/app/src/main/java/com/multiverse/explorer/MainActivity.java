package com.multiverse.explorer;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.DisplayCutout;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;

/**
 * One full-screen window around the game. Everything it shows comes out of the package: requests are answered
 * from the bundled files, and the app does not hold the permission that would let it use the network.
 */
public final class MainActivity extends Activity {
    /** A name Android sets aside for files inside an app. Nothing is ever sent to it. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private WebView web;
    private float left, top, right, bottom;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        start();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void start() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7, 6, 11));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(new Bridge(this), "MVXNative");
        web.setWebViewClient(new Client());
        web.setOnApplyWindowInsetsListener((v, in) -> {
            safeArea(in);
            return in;
        });
        setContentView(web);
        web.requestFocus();
        immersive();
        web.loadUrl(HOME);
    }

    /** Hides the system bars. They come back for a moment with a swipe from the edge. */
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Tells the page how far to keep buttons from camera holes and rounded edges, in its own units. */
    private void safeArea(WindowInsets in) {
        float d = getResources().getDisplayMetrics().density;
        left = top = right = bottom = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = in.getInsets(WindowInsets.Type.displayCutout());
            left = c.left / d; top = c.top / d; right = c.right / d; bottom = c.bottom / d;
        } else if (Build.VERSION.SDK_INT >= 28 && in.getDisplayCutout() != null) {
            DisplayCutout c = in.getDisplayCutout();
            left = c.getSafeInsetLeft() / d; top = c.getSafeInsetTop() / d; right = c.getSafeInsetRight() / d; bottom = c.getSafeInsetBottom() / d;
        }
        sendSafeArea();
    }

    private void sendSafeArea() {
        if (web == null) return;
        web.evaluateJavascript(String.format(Locale.US, "(function(){var s=document.documentElement&&document.documentElement.style;if(!s)return;"
                + "s.setProperty('--safe-l','%.1fpx');s.setProperty('--safe-t','%.1fpx');s.setProperty('--safe-r','%.1fpx');s.setProperty('--safe-b','%.1fpx');"
                + "window.dispatchEvent(new Event('resize'))})()", left, top, right, bottom), null);
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) {
            immersive();
            if (web != null) web.requestFocus();
        }
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Back closes whatever is open. On the title screen with nothing open, it leaves the game. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK && (e.getSource() & android.view.InputDevice.SOURCE_GAMEPAD) != android.view.InputDevice.SOURCE_GAMEPAD) {
            if (e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled()) back();
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    private void back() {
        if (web == null) return;
        web.evaluateJavascript("(function(){return !!(window.mvxBack&&window.mvxBack())})()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    /** Answers every request from the package, and nothing else. */
    private final class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String path = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && path != null && !path.contains("..")) {
                try {
                    InputStream in = getAssets().open("www" + ("/".equals(path) ? "/index.html" : path));
                    String type = type(path);
                    return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), in);
                } catch (IOException missing) {
                    // Falls through to "not found".
                }
            }
            Map<String, String> none = Collections.emptyMap();
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", none, new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            sendSafeArea();
        }

        /** Android may take the page's memory back. The last save is on disk, so open a fresh page. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
            if (web != null) {
                web.destroy();
                web = null;
            }
            if (!isFinishing()) start();
            return true;
        }

        private String type(String p) {
            if (p.endsWith(".js")) return "text/javascript";
            if (p.endsWith(".css")) return "text/css";
            if (p.endsWith(".png")) return "image/png";
            if (p.endsWith(".woff2")) return "font/woff2";
            if (p.endsWith(".json")) return "application/json";
            return "text/html";
        }
    }

    /** What the page may ask the phone to do: keep save files, buzz, and leave. */
    static final class Bridge {
        private final Activity app;
        private final File dir;

        Bridge(Activity app) {
            this.app = app;
            dir = new File(app.getFilesDir(), "saves");
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }

        private File file(String key) {
            return new File(dir, key.replaceAll("[^A-Za-z0-9_-]", "_") + ".json");
        }

        @JavascriptInterface
        public synchronized String read(String key) {
            File f = file(key);
            if (!f.exists()) return "";
            try (FileInputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int n = 0;
                while (n < b.length) {
                    int k = in.read(b, n, b.length - n);
                    if (k < 0) throw new IOException("the file is shorter than it says");
                    n += k;
                }
                return new String(b, StandardCharsets.UTF_8);
            } catch (IOException e) {
                return "";
            }
        }

        /** Whether a file is there at all, so that one that cannot be read is not taken for an empty slot. */
        @JavascriptInterface
        public synchronized boolean has(String key) {
            return file(key).exists();
        }

        /** Writes beside the old file and then swaps, so that a dead battery cannot leave half a save. */
        @JavascriptInterface
        public synchronized boolean write(String key, String value) {
            File f = file(key), t = new File(dir, f.getName() + ".tmp");
            try (FileOutputStream out = new FileOutputStream(t)) {
                out.write(value.getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
            } catch (IOException e) {
                //noinspection ResultOfMethodCallIgnored
                t.delete();
                return false;
            }
            return t.renameTo(f);
        }

        /** The same file under another name, without having to read it. Never onto a file that is there. */
        @JavascriptInterface
        public synchronized boolean move(String from, String to) {
            File a = file(from), b = file(to);
            return a.exists() && !b.exists() && a.renameTo(b);
        }

        @JavascriptInterface
        public synchronized boolean remove(String key) {
            File f = file(key);
            return !f.exists() || f.delete();
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) app.getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(1, Math.min(400, ms)), VibrationEffect.DEFAULT_AMPLITUDE));
        }

        @JavascriptInterface
        public void quit() {
            app.runOnUiThread(app::finishAndRemoveTask);
        }
    }
}
