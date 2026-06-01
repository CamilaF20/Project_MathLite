import express from "express";

import {
    execute
}
from "../controllers/CompilerController.js";

const router =
    express.Router();

router.post(
    "/execute",
    execute
);

export default router;