const express = require("express");
const searchController = require("../controllers/search.controller");
const validate = require("../middleware/validate");
const { searchQuerySchema } = require("../validators/search.validator");

const router = express.Router();

router.get("/", validate(searchQuerySchema, "query"), searchController.search);

module.exports = router;
