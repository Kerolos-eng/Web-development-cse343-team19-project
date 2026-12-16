const searchService = require("../services/search.service");

async function search(req, res) {
  const { q, type } = req.validated.query;

  res.status(200).json(await searchService.search({ q, type }));
}

module.exports = { search };
