// Wandelt eine öffentliche LinkedIn-Beitrags-URL in die offizielle Embed-URL um.
function linkedinEmbed(url) {
  const match = String(url || "").match(/(?:activity-|urn:li:activity:)(\d+)/);
  return match
    ? `https://www.linkedin.com/embed/feed/update/urn:li:activity:${match[1]}`
    : "";
}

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
  linkedinEmbed,
  byPlatform,
  profileUrl,
};
