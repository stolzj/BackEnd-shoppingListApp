function auth(allowedProfiles = []) {
  return (req, res, next) => {
    const profile = req.header("x-profile") || "Users";
    const userId = req.header("x-user-id") || "mock-user";

    if (allowedProfiles.length && !allowedProfiles.includes(profile)) {
      return res.status(403).json({ error: "Forbidden – insufficient profile" });
    }

    req.user = { id: userId, profile };
    next();
  };
}

module.exports = auth;
