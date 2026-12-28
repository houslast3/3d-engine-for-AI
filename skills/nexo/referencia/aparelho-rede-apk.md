# Celular, sensores, rede, multijogador e APK

> Do sensor do aparelho ao aplicativo instalado. Entrada geral: `skills/nexo/SKILL.md`. Nomes válidos de tudo: `catalogo.md`.

## APK Android e iOS

No editor: **📱 APK / iOS** → o editor encontra sozinho o SDK Android e o Java (procura em `C:\Android`,
`%LOCALAPPDATA%\Android\Sdk`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, Android Studio, `JAVA_HOME`…). Se faltar algo, há botões para
baixar (SDK de linha de comando, JDK 17, Android Studio) e para **instalar plataforma + build-tools** pelo `sdkmanager`.
Escolha nome, pacote, versão, orientação, **qualidade (automática lê RAM/núcleos do celular)**, tela sempre acesa,
câmera/microfone, GPS → **📦 Gerar APK**. Com o celular ligado por USB (depuração USB ativa) ele instala e abre sozinho.

* O APK roda **offline**: engine + three.js vão dentro; tela cheia imersiva, cabe em qualquer tela (paisagem/retrato/livre).
* Linha de comando: `studio\\target\\release\\nexo-studio.exe apk projetos/meujogo` (nome = pasta; pacote `com.nexo.<nome>`; instala se houver celular no USB).
* Os sons são sintetizados no próprio aparelho: não há arquivos de som para gravar no APK.
* **O app nunca fica em tela preta muda:** uma camada nativa mostra "Carregando… N%" até o jogo chamar `NexoNative.ready()`; se der erro
  (script, WebView antigo sem import maps, WebView que caiu por memória/GPU, nada em 30 s) ela mostra o motivo, os erros do console,
  o modelo do aparelho e a versão do WebView. Toque para tentar de novo. No PC: `adb logcat -s NexoJogo` e `chrome://inspect`.
* GPU de celular: o céu/IBL usa textura half-float (float32 filtrada não existe em muitas Mali/Adreno e deixava tudo preto) e o WebView usa WebGL2.
* Ícone: coloque `icone.png` na pasta do projeto. APK sai em `projeto/build/`.
* **iOS:** **🍏 Gerar projeto iOS** cria `app-ios/` (XcodeGen + Swift/WKWebView, jogo offline). Num Mac: `brew install xcodegen`,
  `cd app-ios && xcodegen`, abrir no Xcode, escolher a equipe de assinatura e rodar. (Compilar para iOS exige Mac.)

## Dispositivo e sensores

`game.device`:
```js
device.screen            // { width, height, dpr, orientation, landscape }
device.touches           // dedos na tela agora
device.motion / device.orientation / device.tilt   // acelerômetro, giroscópio, inclinação -1..1 (controle por inclinação)
device.sensor('light'|'temperature'|'pressure'|'humidity'|'proximity'|'magnetometer'|'gyroscope'|'accelerometer', v => ...)
await device.battery()   // { level, charging, temperature (no APK) }
device.vibrate([50, 30, 50]); device.keepAwake(); device.fullscreen(); device.lockOrientation('landscape');
await device.location(cb, { watch: true });   await device.camera({ facing: 'environment' }) // → { video, texture }
await device.mic(v => volume);  device.say('Olá'); device.listen(texto => ...);
device.share({ title, url }); device.copy(txt); device.notify('Título', 'texto'); device.openFile(); device.saveFile('a.json', obj); device.screenshot();
await device.ble({ name: 'ESP32', onLine: l => ... })     // Bluetooth LE serial (ESP32, HM-10) → { send(txt) }
await device.serial({ baud: 115200, onLine: l => ... })    // USB serial (Arduino/ESP) → { send(txt) }
await device.midi(msg => ...)
device.info / device.network / device.online / device.quality   // { level 0|1|2, gpu, cores, mem, mobile }
```
Qualidade automática: `quality: "auto"` (padrão) escolhe pelo hardware e a resolução se ajusta sozinha se o FPS cair.
No APK, sensores extras (temperatura, pressão, umidade, luz, proximidade, temperatura da bateria) vêm pela ponte nativa.

## Rede, multijogador, IoT e bancos de dados

Servidor (usado pelo robô e pelo teste no celular): `node ferramentas/servidor-rede.mjs [porta]` — serve o jogo, salas multijogador,
broker **MQTT** (WebSocket `/mqtt` e TCP **1883** para ESP32/Arduino), chave-valor, **SQL** e ponte **FTP**. Mostra o endereço na
rede Wi-Fi para outros aparelhos entrarem.

```js
const sala = game.net.join('sala1', { name: 'Ana' });     // mesma rede, internet ou nuvem (o servidor onde o jogo está)
sala.on('enter', p => ...); sala.on('tiro', (dados, de) => ...); sala.send('tiro', { x: 1 }); sala.set({ placar: 3 });
// os outros jogadores aparecem e se movem sozinhos (avatars:true, sync:true)
game.net.use('http://192.168.0.10:8765');                // apontar para outro servidor (LAN ou nuvem)
const m = game.net.mqtt();                               // ou game.net.mqtt('wss://broker.hivemq.com:8884/mqtt')
m.subscribe('casa/+/temperatura', (v, topico) => ...); m.publish('casa/luz', 'on', { retain: true });
await game.net.get(url); await game.net.post(url, dados); game.net.ws('wss://...').on('message', ...).send({...});
await game.net.kv.set('recorde', 120); await game.net.kv.get('recorde');
await game.net.sql('create table if not exists pts(nome text, n int)');
await game.net.sql('insert into pts values(?,?)', ['ana', 5]); const linhas = await game.net.sql('select * from pts');
// MySQL/Postgres: defina NEXO_MYSQL / NEXO_PG no servidor e use { db:'mysql' } / { db:'postgres' }
await game.net.ftp.list('/', { host, user, pass }); await game.net.ftp.put('/save.json', texto, {...});
const p2p = game.net.p2p(sala, idDoOutro); await p2p.call(); p2p.send({...});   // WebRTC direto
game.net.controller('controle');                         // celulares viram controles (nexo/controle.html)
game.save(); game.load();                                // salvamento local
```
Segurança: defina `NEXO_TOKEN` no servidor para exigir senha nas rotas de dados quando publicar na internet.
