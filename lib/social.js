// Liefert die Profil-URL einer Plattform aus src/_data/social.json.
function profileUrl(profiles, platform) {
  const wanted = String(platform || "").toLowerCase();
  const profile = (profiles || []).find(
    (entry) => String(entry.platform || "").toLowerCase() === wanted
  );
  return profile ? profile.url : "";
}

// Filtert die Social-Einträge nach Plattform (case-insensitiv).
function byPlatform(posts, platform) {
  const wanted = String(platform || "").toLowerCase();
  return (posts || []).filter(
    (post) => String(post.platform || "").toLowerCase() === wanted
  );
}

module.exports = {
  byPlatform,
  profileUrl,
};
