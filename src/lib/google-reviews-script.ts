/**
 * Pure client-safe generator for the $0, zero-credit-card Google Apps Script
 * that watches Gmail for official Google Business Profile review alerts and
 * forwards every new review straight into Johelo Studio (`/api/webhooks/reviews`).
 */
export function buildGoogleReviewsAppsScriptCode(
  webhookUrl: string,
  secret: string,
  businessName = "Johelo Studio"
): string {
  const safeUrl = (webhookUrl || "https://johelostudio.com/api/webhooks/reviews").replace(/"/g, '\\"');
  const safeSecret = (secret || "PULSA_ACTIVAR_PUENTE_GRATIS_EN_ADMIN").replace(/"/g, '\\"');
  const safeBiz = (businessName || "Johelo Studio").replace(/"/g, '\\"');

  return `// =========================================================================
// Johelo Studio · Puente Automático de Reseñas de Google ($0 · Sin tarjeta)
// Lee los correos de "Nueva reseña" que Google envía a tu Gmail y las
// envía automáticamente a johelostudio.com (se activa al llegar a 10).
// =========================================================================
var WEBHOOK_URL = "${safeUrl}";
var SECRET_TOKEN = "${safeSecret}";
var BUSINESS_NAME = "${safeBiz}";
var DONE_LABEL = "johelo-resena-sincronizada";

/**
 * PASO ÚNICO: Ejecuta esta función una sola vez.
 * Verifica la conexión con johelostudio.com y activa la revisión cada hora.
 */
function activarSincronizacionAutomatica() {
  var ping = probarConexion();
  if (!ping) {
    throw new Error("Falló la conexión. Pulsa 'Activar puente gratis' en /admin -> Ajustes y vuelve a copiar el código.");
  }

  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "sincronizarResenasDeGoogle") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger("sincronizarResenasDeGoogle")
    .timeBased()
    .everyHours(1)
    .create();

  sincronizarResenasDeGoogle();
  Logger.log("¡Listo! Sincronización automática activada cada hora.");
}

function probarConexion() {
  var res = UrlFetchApp.fetch(WEBHOOK_URL, {
    method: "post",
    contentType: "application/json",
    headers: { "x-johelo-secret": SECRET_TOKEN },
    payload: JSON.stringify({ action: "ping" }),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  Logger.log("Prueba Johelo Studio (" + code + "): " + res.getContentText());
  return code === 200;
}

function sincronizarResenasDeGoogle() {
  var label = GmailApp.getUserLabelByName(DONE_LABEL) || GmailApp.createLabel(DONE_LABEL);
  var query =
    'from:(google.com) ("reseña" OR "review") ("' +
    BUSINESS_NAME +
    '" OR "Perfil de Negocio" OR "Business Profile") -label:' +
    DONE_LABEL +
    ' newer_than:365d';

  var threads = GmailApp.search(query, 0, 25);
  var batch = [];
  var syncedThreads = [];

  for (var t = 0; t < threads.length; t++) {
    var msgs = threads[t].getMessages();
    var threadMatched = false;

    for (var m = 0; m < msgs.length; m++) {
      var parsed = parsearCorreoResena(msgs[m]);
      if (parsed) {
        batch.push(parsed);
        threadMatched = true;
      }
    }

    if (threadMatched) {
      syncedThreads.push(threads[t]);
    }
  }

  if (!batch.length) {
    Logger.log("Sin reseñas nuevas por ahora.");
    return;
  }

  var res = UrlFetchApp.fetch(WEBHOOK_URL, {
    method: "post",
    contentType: "application/json",
    headers: { "x-johelo-secret": SECRET_TOKEN },
    payload: JSON.stringify({ reviews: batch }),
    muteHttpExceptions: true
  });

  if (res.getResponseCode() === 200) {
    for (var s = 0; s < syncedThreads.length; s++) {
      syncedThreads[s].addLabel(label);
    }
    Logger.log("Reseñas sincronizadas (" + batch.length + "): " + res.getContentText());
  } else {
    Logger.log("Error enviando reseñas (" + res.getResponseCode() + "): " + res.getContentText());
  }
}

function parsearCorreoResena(msg) {
  var subject = (msg.getSubject() || "").trim();
  var raw = (msg.getPlainBody() || "").replace(/\\r\\n/g, "\\n");

  var fullText = (subject + "\\n" + raw).toLowerCase();
  if (fullText.indexOf(BUSINESS_NAME.toLowerCase()) === -1) return null;

  var rating = 5;
  var starIcons = raw.match(/★/g);
  if (starIcons && starIcons.length >= 1 && starIcons.length <= 5) {
    rating = starIcons.length;
  } else {
    var numMatch = raw.match(/([1-5])\\s*(?:de\\s*5|\\\/\\s*5|estrellas?|stars?)/i);
    if (numMatch) rating = Number(numMatch[1]) || 5;
  }

  var author = "";
  var subjAuthor =
    subject.match(/^(.+?)\\s+(?:escribi[óo]|dej[óo]|public[óo]|left|wrote)\\s+(?:una\\s+)?(?:nueva\\s+)?(?:rese[ñn]a|review)/i) ||
    subject.match(/(?:rese[ñn]a|review)\\s+(?:de|from)\\s+(.+?)(?:\\s+en\\s+|\\s+on\\s+|$)/i);
  if (subjAuthor && subjAuthor[1]) {
    author = subjAuthor[1].replace(/^["'«]+|["'»]+$/g, "").trim();
  }

  var lines = raw.split("\\n").map(function (l) { return l.trim(); });
  var stopRe = /^(responder|leer rese|ver rese|ver en google|reply|read review|view review|google llc|has recibido este|you received this|si no quieres|unsubscribe|administrar|manage)/i;
  var noiseRe = /^(https?:\\/\\/|★+|☆+|\\d+\\s*(estrellas?|stars?)|nueva rese|new review|perfil de negocio|google business|tu empresa|your business)/i;

  var candidates = [];
  for (var i = 0; i < lines.length; i++) {
    var ln = lines[i];
    if (!ln) continue;
    if (stopRe.test(ln)) break;
    if (noiseRe.test(ln)) continue;
    if (ln.toLowerCase() === BUSINESS_NAME.toLowerCase()) continue;
    if (!author && ln.length >= 3 && ln.length <= 48 && !/[.!?]$/.test(ln)) {
      author = ln;
      continue;
    }
    if (ln.length >= 12) {
      candidates.push(ln);
    }
  }

  var body = candidates.join(" ").replace(/^["'«“]+|["'»”]+$/g, "").trim();
  if (!author) author = "Cliente verificado";
  if (body.length < 8) return null;

  return {
    review_key: "gmail:" + msg.getId(),
    author_name: author.slice(0, 80),
    rating: rating,
    body: body.slice(0, 1000),
    relative_time: "Google",
    published_at: msg.getDate().toISOString()
  };
}`;
}
