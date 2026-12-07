/**
 * Bildformate für den Bild-Transform.
 *
 * AVIF ist auf dem Raspberry Pi sehr teuer (Build rund 6 Minuten statt einer
 * halben). Darum wird AVIF nur beim Deploy auf GitHub erzeugt. Factory,
 * PR-Vorschau und lokale Builds liefern WebP und JPEG; die HTML-Struktur
 * (<picture>) bleibt dabei gleich. `IMAGE_FORMATS=full` erzwingt alle Formate.
 */
function imageFormats(env = process.env) {
  const full = env.IMAGE_FORMATS === "full" || env.GITHUB_SERVER_URL === "https://github.com";
  return full ? ["avif", "webp", "jpeg"] : ["webp", "jpeg"];
}

module.exports = { imageFormats };
