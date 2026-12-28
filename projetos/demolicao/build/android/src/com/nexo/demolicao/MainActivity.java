package com.nexo.demolicao;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;
import java.util.HashMap;

/** Gerado pelo Nexo Editor: WebView em tela cheia servindo o jogo de assets/www em https://appassets.androidplatform.net/
 *  Uma camada NATIVA de status fica por cima do WebView até o jogo avisar que está pronto (NexoNative.ready()). Se algo der
 *  errado (erro de JS, WebView antigo, processo do WebView caiu, jogo não iniciou) o motivo aparece na tela, nunca tela preta. */
public class MainActivity extends Activity {
    /** núcleo nativo (libnexo.so): ver modulos/nativo/nexo.cpp. Se faltar (outra arquitetura, sem NDK), tudo segue em Java */
    static class Nativo {
        static boolean ok;
        static { try { System.loadLibrary("nexo"); ok = true; } catch (Throwable t) { ok = false; } }
        static native void iniciar(android.content.res.AssetManager am, String[] arquivos);
        static native byte[] ler(String caminho);
        static native void quadro(float ms);
        static native void liga(boolean on);
        static native void alvo(int fps);
        static native String estado();
    }
    WebView web;
    FrameLayout root;
    TextView status;
    volatile boolean ready = false, hardError = false, watchShown = false;
    volatile long started = 0, lastBeat = 0;
    volatile String stage = "abrindo a página";
    final java.util.ArrayList<String> errors = new java.util.ArrayList<>();
    final Handler ui = new Handler(Looper.getMainLooper());
    final HashMap<String, SensorEventListener> sensors = new HashMap<>();
    static final String HOST = "appassets.androidplatform.net";
    static final String TAG = "NexoJogo";

    void setStatus(final String msg, final boolean error) {
        android.util.Log.println(error ? android.util.Log.ERROR : android.util.Log.INFO, TAG, msg);
        ui.post(new Runnable() { public void run() {
            if (status == null) return;
            if (ready && !error) return;
            status.setVisibility(View.VISIBLE); status.setText(msg);
            status.setTextColor(error ? 0xffffd7d7 : 0xffb8b2a6); status.setGravity(error ? (Gravity.TOP | Gravity.START) : Gravity.CENTER);
            status.setBackgroundColor(error ? 0xf00b0d12 : 0xff07090d);
        } });
    }
    String webViewVersion() {
        try { if (Build.VERSION.SDK_INT >= 26) { android.content.pm.PackageInfo p = WebView.getCurrentWebViewPackage(); if (p != null) return p.packageName + " " + p.versionName; } } catch (Throwable t) { }
        return "desconhecida";
    }
    String report(String why) {
        StringBuilder sb = new StringBuilder("O jogo não abriu.\n\n").append(why).append("\n\n");
        synchronized (errors) { if (!errors.isEmpty()) { sb.append("Erros do jogo:\n"); for (String e : errors) sb.append("• ").append(e).append('\n'); sb.append('\n'); } }
        sb.append("Aparelho: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append(" · Android ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT).append(")\n");
        sb.append("WebView: ").append(webViewVersion()).append("\n");
        long now = android.os.SystemClock.elapsedRealtime();
        sb.append("Etapa: ").append(stage).append(" · ").append((now - started) / 1000).append(" s desde a abertura · último sinal do JS: ").append(lastBeat == 0 ? "nenhum" : ((now - lastBeat) / 1000) + " s atrás").append("\n\n");
        sb.append("Dicas: atualize \"Android System WebView\" e \"Chrome\" na Play Store. No PC: adb logcat -s NexoJogo  ·  chrome://inspect mostra o console.\n\nToque para tentar de novo.");
        return sb.toString();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Nativo.ok) try { Nativo.iniciar(getAssets(), new String[]{"www/nexo/vendor/makehuman/humano.bin", "www/nexo/vendor/fotos/quadra-g-0c.webp", "www/nexo/vendor/gente.bin", "www/nexo/vendor/fotos/vegetacao-l-0.etc2.bin", "www/vendor/three/examples/jsm/libs/rhino3dm/rhino3dm.wasm", "www/nexo/vendor/fotos/quadra-l-0.etc2.bin", "www/vendor/three/build/three.webgpu.js", "www/vendor/three/build/three.webgpu.nodes.js", "www/vendor/three/build/three.core.js", "www/nexo/vendor/fotos/vegetacao-l-0a.webp", "www/nexo/vendor/fotos/vegetacao-l-1.astc.bin", "www/nexo/vendor/fotos/quadra-l-0c.webp", "www/vendor/three/examples/jsm/libs/draco/gltf/draco_encoder.js", "www/vendor/three/examples/jsm/libs/draco/draco_encoder.js", "www/vendor/three/examples/jsm/libs/draco/draco_decoder.js", "www/nexo/vendor/fotos/vegetacao-l-0c.webp", "www/vendor/three/examples/jsm/libs/ammo.wasm.wasm", "www/vendor/three/build/three.module.js", "www/vendor/three/build/three.webgpu.min.js", "www/vendor/three/build/three.webgpu.nodes.min.js", "www/nexo/vendor/fotos/vegetacao-l-1c.webp", "www/nexo/vendor/carros.js", "www/vendor/three/examples/jsm/libs/basis/basis_transcoder.wasm", "www/vendor/three/examples/jsm/libs/draco/gltf/draco_decoder.js", "www/vendor/three/examples/jsm/libs/lottie_canvas.module.js", "www/vendor/three/examples/jsm/libs/opentype.module.js", "www/nexo/vendor/pyro/bola-g.webp", "www/nexo/vendor/pyro/bola-r.webp", "www/nexo/vendor/fotos/fachada-l-0.etc2.bin", "www/vendor/three/examples/jsm/libs/ammo.wasm.js", "www/nexo/vendor/fotos/fachada-g-0c.webp", "www/vendor/three/build/three.core.min.js", "www/nexo/vendor/fotos/gente-l-0a.webp", "www/vendor/three/build/three.module.min.js", "www/vendor/three/examples/jsm/lights/RectAreaLightTexturesLib.js", "www/nexo/vendor/pyro/ar-r.webp", "www/nexo/vendor/fotos/gente-l-0.etc2.bin", "www/nexo/vendor/pyro/ar-g.webp", "www/nexo/vendor/pyro/agua-g.webp", "www/nexo/vendor/pyro/agua-r.webp", "www/vendor/three/examples/jsm/libs/draco/draco_decoder.wasm", "www/nexo/vendor/pyro/fumaca-r.webp", "www/nexo/vendor/pyro/fumaca-g.webp", "www/nexo/vendor/fotos/gente-l-0c.webp", "www/nexo/vendor/pyro/agua-a.webp", "www/nexo/vendor/pyro/chama-g.webp", "www/nexo/vendor/pyro/chama-r.webp", "www/vendor/three/examples/jsm/libs/draco/gltf/draco_decoder.wasm", "www/nexo/vendor/pyro/bola-b.webp", "www/nexo/vendor/pyro/terra-r.webp", "www/nexo/vendor/pyro/terra-g.webp", "www/vendor/three/examples/jsm/libs/chevrotain.module.min.js", "www/nexo/vendor/pyro/fumaca-a.webp", "www/vendor/three/examples/jsm/libs/rhino3dm/rhino3dm.js", "www/vendor/three/examples/jsm/libs/rhino3dm/rhino3dm.module.js", "www/nexo/vendor/fotos/fachada-l-0c.webp", "www/nexo/decoracao.js", "www/nexo/vendor/pyro/bola-a.webp", "www/nexo/vendor/pyro/ar-a.webp", "www/nexo/robo.js", "www/vendor/three/examples/jsm/loaders/GLTFLoader.js", "www/nexo/vendor/pyro/ar-b.webp", "www/nexo/vendor/pyro/chama-a.webp", "www/vendor/three/examples/jsm/loaders/FBXLoader.js", "www/vendor/three/examples/jsm/libs/utif.module.js", "www/nexo/vendor/pyro/terra-a.webp", "www/vendor/three/examples/jsm/libs/fflate.module.js", "www/vendor/three/examples/jsm/controls/ArcballControls.js", "www/vendor/three/examples/jsm/exporters/GLTFExporter.js", "www/vendor/three/examples/jsm/loaders/ColladaLoader.js", "www/nexo/forge.js", "www/nexo/nexo.js", "www/vendor/three/examples/jsm/loaders/VRMLLoader.js", "www/vendor/three/examples/jsm/loaders/SVGLoader.js", "www/nexo/vendor/som/sound-engine.js", "www/nexo/character.js", "www/vendor/three/examples/jsm/tsl/display/SMAANode.js", "www/vendor/three/examples/jsm/loaders/EXRLoader.js", "www/nexo/vegetacao.js", "www/nexo/bake.js", "www/vendor/three/examples/jsm/loaders/LDrawLoader.js", "www/vendor/three/examples/jsm/libs/draco/draco_wasm_wrapper.js", "www/vendor/three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js", "www/vendor/three/examples/jsm/libs/basis/basis_transcoder.js", "www/nexo/camadas.js", "www/nexo/demolicao.js", "www/nexo/sons.js", "www/vendor/three/examples/jsm/postprocessing/SMAAPass.js", "www/nexo/generators.js", "www/vendor/three/examples/jsm/controls/TransformControls.js"}); } catch (Throwable t) { Nativo.ok = false; android.util.Log.w(TAG, "nativo: " + t); }
        if (true) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams lp = getWindow().getAttributes(); lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES; getWindow().setAttributes(lp); }
        getWindow().getDecorView().setBackgroundColor(0xff07090d);
        WebView.setWebContentsDebuggingEnabled(true); // chrome://inspect no PC mostra o console do jogo
        root = new FrameLayout(this); root.setBackgroundColor(0xff07090d);
        status = new TextView(this); status.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14); status.setPadding(48, 48, 48, 48); status.setTypeface(android.graphics.Typeface.MONOSPACE);
        status.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { if (!ready) recreate(); } });
        createWeb();
        root.addView(status, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        setStatus("Carregando o jogo…", false);
        immersive();
        if (Build.VERSION.SDK_INT >= 23) {
            java.util.ArrayList<String> want = new java.util.ArrayList<>();
            // só o que o jogo pediu no editor (câmera/microfone/GPS); Bluetooth NÃO é pedido ao abrir (o diálogo travava a abertura em alguns aparelhos)
            for (String p : new String[]{"android.permission.CAMERA", "android.permission.RECORD_AUDIO", "android.permission.ACCESS_FINE_LOCATION"})
                try { if (hasPerm(p) && checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) want.add(p); } catch (Exception e) { }
            if (!want.isEmpty()) requestPermissions(want.toArray(new String[0]), 1);
        }
        iniciarServidor();
        web.loadUrl("https://" + HOST + "/index.html");
        // vigia por batimentos: o JS manda NexoNative.beat(etapa) a cada 1,5 s. Carregar devagar NÃO é erro;
        // erro é o JS nunca começar, ou parar de responder (thread travada: GPU compilando shaders, memória).
        started = android.os.SystemClock.elapsedRealtime();
        ui.postDelayed(new Runnable() { public void run() {
            if (ready || web == null) return;
            long now = android.os.SystemClock.elapsedRealtime(), el = now - started, quiet = lastBeat == 0 ? el : now - lastBeat;
            if (!hardError) {
                if (lastBeat == 0 && el > 20000) { watchShown = true; setStatus(report("O JavaScript do jogo não começou a rodar em 20 s (WebView sem suporte a módulos/import maps, ou a página não carregou)."), true); }
                else if (lastBeat != 0 && quiet > 25000) { watchShown = true; setStatus(report("O jogo parou de responder durante: " + stage + " (sem sinal há " + quiet / 1000 + " s). Provável: a GPU travou compilando shaders ou faltou memória. Aguarde mais um pouco ou tente com qualidade Baixa."), true); }
                else if (el > 240000) { watchShown = true; setStatus(report("O jogo ainda está carregando após 4 min (o JS responde, mas não termina)."), true); }
                else if (lastBeat != 0) { watchShown = false; setStatus(stage + "\n\n" + el / 1000 + " s", false); }
            }
            ui.postDelayed(this, 2000);
        } }, 2000);
    }


    // ============================================================================ servidor embutido (multijogador na mesma rede)
    // Ao abrir o app, o celular vira servidor: salas por WebSocket em /__net/room (mesmo protocolo do servidor do PC), lista em
    // /__net/info e os arquivos do jogo para quem abrir http://<ip-do-celular>:8765/ no navegador (outro celular ou PC no mesmo Wi-Fi).
    volatile java.net.ServerSocket servidor; volatile int servidorPorta = 0;
    final HashMap<String, HashMap<String, Cliente>> salas = new HashMap<>(); int proxId = 1;
    class Cliente {
        final java.io.OutputStream out; final String id, nome; String meta;
        Cliente(java.io.OutputStream o, String i, String n) { out = o; id = i; nome = n; }
        synchronized void enviar(String s) { try { byte[] p = s.getBytes("UTF-8"); java.io.ByteArrayOutputStream h = new java.io.ByteArrayOutputStream(p.length + 10); h.write(0x81);
            if (p.length < 126) h.write(p.length); else if (p.length < 65536) { h.write(126); h.write((p.length >> 8) & 255); h.write(p.length & 255); } else { h.write(127); for (int k = 7; k >= 0; k--) h.write((int) (((long) p.length >> (8 * k)) & 255)); }
            h.write(p); out.write(h.toByteArray()); out.flush(); } catch (Exception e) { } }
        org.json.JSONObject json() { org.json.JSONObject o = new org.json.JSONObject(); try { o.put("id", id); o.put("name", nome); if (meta != null) o.put("meta", new org.json.JSONObject(meta)); } catch (Exception e) { } return o; }
    }
    void iniciarServidor() { new Thread(new Runnable() { public void run() {
        for (int p : new int[]{8765, 8790}) { try { java.net.ServerSocket ss = new java.net.ServerSocket(); ss.setReuseAddress(true); ss.bind(new java.net.InetSocketAddress(p)); servidor = ss; servidorPorta = p; break; } catch (Exception e) { } }
        if (servidor == null) { android.util.Log.w(TAG, "servidor: portas 8765/8790 ocupadas"); return; }
        android.util.Log.i(TAG, "servidor multijogador: http://" + ipLocal() + ":" + servidorPorta + "/");
        while (servidor != null && !servidor.isClosed()) { try { final java.net.Socket s = servidor.accept(); s.setTcpNoDelay(true); new Thread(new Runnable() { public void run() { atender(s); } }, "nexo-cliente").start(); } catch (Exception e) { } }
    } }, "nexo-servidor").start(); }
    static String ipLocal() {
        try { for (java.net.NetworkInterface ni : java.util.Collections.list(java.net.NetworkInterface.getNetworkInterfaces())) { if (!ni.isUp() || ni.isLoopback()) continue;
            for (java.net.InetAddress a : java.util.Collections.list(ni.getInetAddresses())) if (a instanceof java.net.Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress(); } } catch (Exception e) { }
        return "";
    }
    static String lerLinha(java.io.InputStream in) throws java.io.IOException { StringBuilder sb = new StringBuilder(); int c = 0; while ((c = in.read()) >= 0) { if (c == '\n') break; if (c != '\r') sb.append((char) c); if (sb.length() > 8192) break; } return (c < 0 && sb.length() == 0) ? null : sb.toString(); }
    static void lerTudo(java.io.InputStream in, byte[] b) throws java.io.IOException { int o = 0; while (o < b.length) { int n = in.read(b, o, b.length - o); if (n < 0) throw new java.io.EOFException(); o += n; } }
    static void responder(java.io.OutputStream out, int st, String tipo, byte[] corpo) throws java.io.IOException {
        out.write(("HTTP/1.1 " + st + (st == 200 ? " OK" : " Erro") + "\r\nContent-Type: " + tipo + "\r\nContent-Length: " + corpo.length + "\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n").getBytes("UTF-8")); out.write(corpo); out.flush(); }
    String info() { try { org.json.JSONObject o = new org.json.JSONObject(); o.put("server", "nexo-apk"); o.put("port", servidorPorta); String ip = ipLocal(); org.json.JSONArray ips = new org.json.JSONArray(), lan = new org.json.JSONArray();
        if (ip.length() > 0) { ips.put(ip); lan.put("http://" + ip + ":" + servidorPorta + "/"); } o.put("ips", ips); o.put("lan", lan); org.json.JSONArray rs = new org.json.JSONArray();
        synchronized (salas) { for (java.util.Map.Entry<String, HashMap<String, Cliente>> e : salas.entrySet()) { org.json.JSONObject r = new org.json.JSONObject(); r.put("room", e.getKey()); org.json.JSONArray ps = new org.json.JSONArray(); Object meta = org.json.JSONObject.NULL;
            for (Cliente c : e.getValue().values()) { ps.put(c.json()); if (meta == org.json.JSONObject.NULL && c.meta != null) try { meta = new org.json.JSONObject(c.meta); } catch (Exception x) { } } r.put("players", ps); r.put("meta", meta); rs.put(r); } }
        o.put("rooms", rs); return o.toString(); } catch (Exception e) { return "{}"; } }
    void atender(java.net.Socket s) {
        try { java.io.InputStream in = new java.io.BufferedInputStream(s.getInputStream()); java.io.OutputStream out = new java.io.BufferedOutputStream(s.getOutputStream());
            String linha = lerLinha(in); if (linha == null) { s.close(); return; } HashMap<String, String> h = new HashMap<>(); String l;
            while ((l = lerLinha(in)) != null && l.length() > 0) { int i = l.indexOf(':'); if (i > 0) h.put(l.substring(0, i).trim().toLowerCase(), l.substring(i + 1).trim()); }
            String[] partes = linha.split(" "); String alvo = partes.length > 1 ? partes[1] : "/", caminho = alvo, query = ""; int q = alvo.indexOf('?'); if (q >= 0) { caminho = alvo.substring(0, q); query = alvo.substring(q + 1); }
            HashMap<String, String> qs = new HashMap<>(); for (String kv : query.split("&")) { int e = kv.indexOf('='); if (e > 0) qs.put(java.net.URLDecoder.decode(kv.substring(0, e), "UTF-8"), java.net.URLDecoder.decode(kv.substring(e + 1), "UTF-8")); }
            if ("OPTIONS".equals(partes[0])) { responder(out, 200, "text/plain", new byte[0]); s.close(); return; }
            if ("/__net/room".equals(caminho) && h.containsKey("sec-websocket-key")) { sala(s, in, out, h.get("sec-websocket-key"), qs); return; }
            if ("/__net/info".equals(caminho) || "/__net/rooms".equals(caminho)) { responder(out, 200, "application/json", info().getBytes("UTF-8")); s.close(); return; }
            String p = java.net.URLDecoder.decode(caminho, "UTF-8"); if (p.endsWith("/")) p += "index.html"; if (p.contains("..")) { responder(out, 403, "text/plain", new byte[0]); s.close(); return; }
            try { InputStream a = getAssets().open("www" + p); java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream(); byte[] buf = new byte[65536]; int n; while ((n = a.read(buf)) > 0) b.write(buf, 0, n); a.close();
                String m = mime(p); responder(out, 200, m.startsWith("text/") || m.endsWith("json") || m.endsWith("javascript") ? m + "; charset=utf-8" : m, b.toByteArray()); }
            catch (Exception e) { responder(out, 404, "text/plain", "404".getBytes("UTF-8")); }
            s.close();
        } catch (Exception e) { try { s.close(); } catch (Exception x) { } }
    }
    void sala(java.net.Socket s, java.io.InputStream in, java.io.OutputStream out, String chave, HashMap<String, String> qs) throws Exception {
        String acc = android.util.Base64.encodeToString(java.security.MessageDigest.getInstance("SHA-1").digest((chave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes("UTF-8")), android.util.Base64.NO_WRAP);
        out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").getBytes("UTF-8")); out.flush();
        final String nomeSala = qs.containsKey("room") ? qs.get("room") : "geral"; final Cliente c; final HashMap<String, Cliente> sala;
        synchronized (salas) { c = new Cliente(out, "p" + (proxId++), qs.containsKey("name") ? qs.get("name") : "jogador"); c.meta = qs.get("meta");
            HashMap<String, Cliente> sl = salas.get(nomeSala); if (sl == null) { sl = new HashMap<>(); salas.put(nomeSala, sl); } sala = sl;
            org.json.JSONArray js = new org.json.JSONArray(); for (Cliente o : sala.values()) js.put(o.json());
            c.enviar(new org.json.JSONObject().put("type", "welcome").put("id", c.id).put("players", js).toString());
            String ent = new org.json.JSONObject().put("type", "enter").put("player", c.json()).toString(); for (Cliente o : sala.values()) o.enviar(ent); sala.put(c.id, c); }
        android.util.Log.i(TAG, "sala \"" + nomeSala + "\": " + c.nome + " entrou");
        java.io.ByteArrayOutputStream frag = new java.io.ByteArrayOutputStream();
        try { while (true) { int b0 = in.read(); if (b0 < 0) break; int b1 = in.read(); if (b1 < 0) break; boolean fin = (b0 & 0x80) != 0; int op = b0 & 15; long len = b1 & 127;
                if (len == 126) len = ((long) in.read() << 8) | in.read(); else if (len == 127) { len = 0; for (int k = 0; k < 8; k++) len = (len << 8) | in.read(); }
                byte[] mk = null; if ((b1 & 0x80) != 0) { mk = new byte[4]; lerTudo(in, mk); } if (len > 4000000) break; byte[] p = new byte[(int) len]; lerTudo(in, p); if (mk != null) for (int i = 0; i < p.length; i++) p[i] ^= mk[i & 3];
                if (op == 8) break; if (op == 9) { synchronized (c) { out.write(0x8A); out.write(p.length); out.write(p); out.flush(); } continue; } if (op == 10) continue;
                frag.write(p); if (!fin) continue; String txt = frag.toString("UTF-8"); frag.reset();
                try { org.json.JSONObject m = new org.json.JSONObject(txt); if (!"msg".equals(m.optString("type"))) continue; String para = m.isNull("to") ? "" : m.optString("to", "");
                    org.json.JSONObject sa = new org.json.JSONObject().put("type", "msg").put("event", m.opt("event")).put("from", c.id); if (m.has("data")) sa.put("data", m.get("data")); String saida = sa.toString();
                    java.util.ArrayList<Cliente> alvos; synchronized (salas) { alvos = new java.util.ArrayList<>(sala.values()); }
                    for (Cliente o : alvos) if (o != c && (para.length() == 0 || para.equals(o.id))) o.enviar(saida); } catch (Exception e) { }
            } } catch (Exception e) { }
        synchronized (salas) { sala.remove(c.id); String sai = new org.json.JSONObject().put("type", "leave").put("id", c.id).toString(); for (Cliente o : sala.values()) o.enviar(sai); if (sala.isEmpty()) salas.remove(nomeSala); }
        android.util.Log.i(TAG, "sala \"" + nomeSala + "\": " + c.nome + " saiu"); try { s.close(); } catch (Exception e) { }
    }

    void createWeb() {
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true); s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT); s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        web.setBackgroundColor(0xff07090d);
        // processo de renderização do WebView com prioridade alta (não é rebaixado quando o sistema aperta a memória/CPU)
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        // toque SEM espera do vsync: o Android entrega cada evento na hora (Android 11+), em vez de juntar por quadro = menos atraso no joystick/olhar
        web.setOnTouchListener(new View.OnTouchListener() { public boolean onTouch(View v, android.view.MotionEvent e) { if (Build.VERSION.SDK_INT >= 30 && e.getActionMasked() == android.view.MotionEvent.ACTION_DOWN) v.requestUnbufferedDispatch(e); return false; } });
        web.addJavascriptInterface(new Bridge(), "NexoNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                String p = r.getUrl().getPath(); if (p == null || p.equals("/")) p = "/index.html";
                HashMap<String, String> h = new HashMap<>(); h.put("Access-Control-Allow-Origin", "*"); h.put("Cache-Control", "no-cache");
                try { byte[] pronto = Nativo.ok ? Nativo.ler("www" + p) : null; InputStream in = pronto != null ? new java.io.ByteArrayInputStream(pronto) : getAssets().open("www" + p);
                    String m = mime(p); return new WebResourceResponse(m, m.startsWith("text/") || m.endsWith("json") || m.endsWith("javascript") ? "utf-8" : null, 200, "OK", h, in); }
                catch (Exception e) { android.util.Log.w(TAG, "arquivo não encontrado no APK: www" + p); return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new java.io.ByteArrayInputStream(new byte[0])); }
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, android.webkit.WebResourceError e) {
                if (r.isForMainFrame()) { hardError = true; } if (r.isForMainFrame()) setStatus(report("Falha ao abrir a página: " + e.getDescription()), true);
            }
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                // o processo do WebView caiu (memória/GPU): não derruba o app, explica e deixa tentar de novo
                boolean crash = Build.VERSION.SDK_INT >= 26 && d.didCrash();
                ready = false; hardError = true; root.removeView(web); web.destroy(); web = null;
                setStatus(report(crash ? "O WebView travou (falha de GPU/driver ou script)." : "O Android fechou o jogo por falta de memória. Feche outros apps ou use qualidade Baixa."), true);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                boolean err = m.messageLevel() == android.webkit.ConsoleMessage.MessageLevel.ERROR;
                String line = m.message() + " @" + m.sourceId().replace("https://" + HOST + "/", "") + ":" + m.lineNumber();
                android.util.Log.println(err ? android.util.Log.ERROR : android.util.Log.INFO, TAG, line);
                if (err) synchronized (errors) { errors.add(line); while (errors.size() > 8) errors.remove(0); }
                return true;
            }
            @Override public void onPermissionRequest(final PermissionRequest req) { runOnUiThread(new Runnable() { public void run() { req.grant(req.getResources()); } }); }
            // sem isto o WebView desenha um pôster padrão (ícone cinza) para <video> sem imagem
            @Override public android.graphics.Bitmap getDefaultVideoPoster() { return android.graphics.Bitmap.createBitmap(1, 1, android.graphics.Bitmap.Config.ARGB_8888); }
        });
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }
    boolean hasPerm(String p) { try { String[] r = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions; if (r != null) for (String x : r) if (x.equals(p)) return true; } catch (Exception e) { } return false; }
    void immersive() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    @Override protected void onPause() { super.onPause(); if (web == null) return; web.onPause(); web.evaluateJavascript("window.game&&game.pause&&game.state==='playing'&&game.pause()", null); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { try { if (servidor != null) servidor.close(); } catch (Exception e) { } servidor = null; ui.removeCallbacksAndMessages(null); if (web != null) { web.destroy(); web = null; } super.onDestroy(); }
    @Override public void onBackPressed() { if (web == null) { finish(); return; } web.evaluateJavascript("(window.game&&game.state==='playing')?(game.pause(),'1'):'0'", new android.webkit.ValueCallback<String>() { public void onReceiveValue(String v) { if (!"\"1\"".equals(v)) finish(); } }); }
    static String mime(String p) {
        String l = p.toLowerCase();
        if (l.endsWith(".html")) return "text/html"; if (l.endsWith(".js") || l.endsWith(".mjs")) return "text/javascript"; if (l.endsWith(".json")) return "application/json";
        if (l.endsWith(".css")) return "text/css"; if (l.endsWith(".png")) return "image/png"; if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg"; if (l.endsWith(".webp")) return "image/webp";
        if (l.endsWith(".svg")) return "image/svg+xml"; if (l.endsWith(".mp3")) return "audio/mpeg"; if (l.endsWith(".ogg")) return "audio/ogg"; if (l.endsWith(".wav")) return "audio/wav";
        if (l.endsWith(".glb")) return "model/gltf-binary"; if (l.endsWith(".gltf")) return "model/gltf+json"; if (l.endsWith(".wasm")) return "application/wasm"; if (l.endsWith(".mp4")) return "video/mp4";
        return "application/octet-stream";
    }

    /** window.NexoNative no JavaScript */
    class Bridge {
        /** o jogo terminou de carregar: some a camada de status nativa */
        @JavascriptInterface public void ready() { ready = true; ui.post(new Runnable() { public void run() { status.setVisibility(View.GONE); } }); android.util.Log.i(TAG, "jogo pronto"); }
        /** etapa do carregamento (espelha a barra do jogo) ou erro fatal (error=true) */
        @JavascriptInterface public void beat(String st) { lastBeat = android.os.SystemClock.elapsedRealtime(); if (st != null && st.length() > 0) stage = st; }
        @JavascriptInterface public void status(String msg, boolean error) { lastBeat = android.os.SystemClock.elapsedRealtime(); if (!error) stage = msg; if (error) { hardError = true; synchronized (errors) { errors.add(msg); } setStatus(report("Erro ao iniciar o jogo."), true); } else if (!hardError) setStatus(msg, false); }
        @JavascriptInterface public String quality() {
            int forced = -1; if (forced >= 0) return String.valueOf(forced);
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE); ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo(); am.getMemoryInfo(mi);
            double gb = mi.totalMem / 1073741824.0; int cores = Runtime.getRuntime().availableProcessors(); boolean low = am.isLowRamDevice();
            int q = (low || gb < 3) ? 0 : (gb >= 7 && cores >= 8) ? 1 : 0; return String.valueOf(q);
        }
        /** taxa da tela pedida pelo jogo (Opções → Limite de FPS): 30/60 → modo de 60 Hz; 0 → a maior disponível.
         *  Tela a 120 Hz num celular fraco faz a GPU desenhar o dobro, esquentar e baixar a resolução. */
        @JavascriptInterface public void refresh(final int hz) { ui.post(new Runnable() { public void run() { try {
            if (Build.VERSION.SDK_INT < 23) return; android.view.Display d = getWindowManager().getDefaultDisplay(); android.view.Display.Mode atual = d.getMode(), melhor = null; float alvo = hz <= 0 ? 1000f : (hz <= 60 ? 60f : hz);
            for (android.view.Display.Mode m : d.getSupportedModes()) { if (m.getPhysicalWidth() != atual.getPhysicalWidth() || m.getPhysicalHeight() != atual.getPhysicalHeight()) continue;
                if (melhor == null) { melhor = m; continue; } float dm = Math.abs(m.getRefreshRate() - alvo), db = Math.abs(melhor.getRefreshRate() - alvo); if (dm < db) melhor = m; }
            if (melhor != null) { WindowManager.LayoutParams lp = getWindow().getAttributes(); lp.preferredDisplayModeId = melhor.getModeId(); getWindow().setAttributes(lp); android.util.Log.i(TAG, "tela: " + melhor.getRefreshRate() + " Hz"); }
        } catch (Throwable t) { android.util.Log.w(TAG, "refresh: " + t); } } }); }
        /** porta do servidor embutido (0 = não subiu) e o endereço para outros entrarem */
        @JavascriptInterface public int servidorPorta() { return servidorPorta; }
        @JavascriptInterface public String servidorInfo() { return info(); }
        /** IPv4 da Wi-Fi/rede local (para achar servidores Nexo na mesma rede); "" se não houver */
        @JavascriptInterface public String localIp() {
            try { for (java.net.NetworkInterface ni : java.util.Collections.list(java.net.NetworkInterface.getNetworkInterfaces())) { if (!ni.isUp() || ni.isLoopback()) continue;
                for (java.net.InetAddress a : java.util.Collections.list(ni.getInetAddresses())) if (a instanceof java.net.Inet4Address && a.isSiteLocalAddress()) return a.getHostAddress(); } } catch (Exception e) { }
            return "";
        }
        @JavascriptInterface public String info() {
            ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE); ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo(); am.getMemoryInfo(mi);
            return "{\"model\":\"" + Build.MODEL + "\",\"maker\":\"" + Build.MANUFACTURER + "\",\"android\":" + Build.VERSION.SDK_INT + ",\"ramGB\":" + (mi.totalMem / 1073741824.0) + ",\"cores\":" + Runtime.getRuntime().availableProcessors() + "}";
        }
        @JavascriptInterface public String battery() {
            Intent i = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED)); if (i == null) return "null";
            int lvl = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), sc = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100), st = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1), t = i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0);
            boolean ch = st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL;
            return "{\"level\":" + (lvl / (double) sc) + ",\"charging\":" + ch + ",\"temperature\":" + (t / 10.0) + "}";
        }
        @JavascriptInterface public void vibrate(String pattern) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE); if (v == null) return; String[] parts = pattern.split(",");
            if (parts.length == 1) { long ms = Long.parseLong(parts[0].trim()); if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(ms); }
            else { long[] p = new long[parts.length + 1]; for (int k = 0; k < parts.length; k++) p[k + 1] = Long.parseLong(parts[k].trim()); if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1)); else v.vibrate(p, -1); }
        }
        @JavascriptInterface public void startSensor(String kind, final String id, final int hz) {
            final SensorManager sm = (SensorManager) getSystemService(Context.SENSOR_SERVICE); int type;
            switch (kind) { case "temperature": type = Sensor.TYPE_AMBIENT_TEMPERATURE; break; case "pressure": type = Sensor.TYPE_PRESSURE; break; case "humidity": type = Sensor.TYPE_RELATIVE_HUMIDITY; break;
                case "light": type = Sensor.TYPE_LIGHT; break; case "proximity": type = Sensor.TYPE_PROXIMITY; break; case "magnetometer": type = Sensor.TYPE_MAGNETIC_FIELD; break; case "gyroscope": type = Sensor.TYPE_GYROSCOPE; break;
                case "gravity": type = Sensor.TYPE_GRAVITY; break; case "linear": type = Sensor.TYPE_LINEAR_ACCELERATION; break; case "steps": type = Sensor.TYPE_STEP_COUNTER; break; default: type = Sensor.TYPE_ACCELEROMETER; }
            Sensor s = sm.getDefaultSensor(type);
            if (s == null) { final String k2 = kind; runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("console.warn('[Nexo] sensor " + k2 + " nao existe neste aparelho')", null); } }); return; }
            SensorEventListener l = new SensorEventListener() {
                long last = 0;
                public void onSensorChanged(SensorEvent e) { long now = System.currentTimeMillis(); if (now - last < 1000 / Math.max(1, hz)) return; last = now;
                    final String val = e.values.length >= 3 && e.sensor.getType() != Sensor.TYPE_LIGHT && e.sensor.getType() != Sensor.TYPE_PROXIMITY && e.sensor.getType() != Sensor.TYPE_PRESSURE && e.sensor.getType() != Sensor.TYPE_AMBIENT_TEMPERATURE && e.sensor.getType() != Sensor.TYPE_RELATIVE_HUMIDITY
                        ? "{x:" + e.values[0] + ",y:" + e.values[1] + ",z:" + e.values[2] + "}" : String.valueOf(e.values[0]);
                    runOnUiThread(new Runnable() { public void run() { web.evaluateJavascript("window.__nexoSensor&&__nexoSensor['" + id + "']&&__nexoSensor['" + id + "'](" + val + ")", null); } }); }
                public void onAccuracyChanged(Sensor s, int a) { }
            };
            sensors.put(id, l); sm.registerListener(l, s, SensorManager.SENSOR_DELAY_GAME);
        }
        @JavascriptInterface public void stopSensor(String id) { SensorEventListener l = sensors.remove(id); if (l != null) ((SensorManager) getSystemService(Context.SENSOR_SERVICE)).unregisterListener(l); }
        /** núcleo nativo: desempenho(true|false) liga/desliga o governador de CPU · quadro(ms) alimenta o controle de clock · estado em JSON */
        @JavascriptInterface public void desempenho(boolean on) { if (Nativo.ok) Nativo.liga(on); }
        @JavascriptInterface public void quadro(float ms) { if (Nativo.ok) Nativo.quadro(ms); }
        @JavascriptInterface public void alvoFps(int fps) { if (Nativo.ok) Nativo.alvo(fps); }
        @JavascriptInterface public String nativo() { return Nativo.ok ? Nativo.estado() : "{}"; }
        @JavascriptInterface public void keepAwake(final boolean on) { runOnUiThread(new Runnable() { public void run() { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } }); }
        @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { public void run() { finish(); } }); }
    }
}
