const auth = require("../services/auth.service");
const { toCurrentUser } = require("../services/user.service");

async function register(req, res) {
  res.status(201).json(await auth.register(req.validated.body));
}

async function login(req, res) {
  res.json(await auth.login(req.validated.body));
}

function me(req, res) {
  res.json({ user: toCurrentUser(req.user) });
}

module.exports = { register, login, me };
