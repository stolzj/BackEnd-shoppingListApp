/* 
ORIGINAL USER AUTH (commented for later user)
if used (tested on http://localhost:3000/shoppingList/list) - {"error":"Forbidden - insufficient profile"}

function auth(allowedProfiles = []) {
  return (req, res, next) => {
    const profile = req.header("x-profile"); // "Users"/"Authorities"

    if (!profile || !allowedProfiles.includes(profile)) {
      return res.status(403).json({
        error: "Forbidden – insufficient profile"
      });
    }

    // mock
    req.user = {
      id: req.header("x-user-id") || "mock-user",
      profile
    };

    next();
  };
}

module.exports = auth;
 */


/*
TEMPORARY AUTH FOR TESTING PURPOSES
Testing URLs:
http://localhost:3000/shoppingList/get?id=6345f341ae23s33 - GET
http://localhost:3000/shoppingList/list - GET

POSTs tested in powershell
*/
function auth(allowedProfiles = []) {
  return (req, res, next) => {
    // mock
    req.user = {
      id: "mock-user",
      profile: "mock-profile"
    };

    next();
  };
}

module.exports = auth;