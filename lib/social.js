// Wandelt eine öffentliche LinkedIn-Beitrags-URL in die offizielle Embed-URL um.
function linkedinEmbed(url) {
  const match = String(url || "").match(/(?:activity-|urn:li:activity:)(\d+)/);
  return match
    ? `https://www.linkedin.com/embed/feed/update/urn:li:activity:${match[1]}`
    : "";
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
};
