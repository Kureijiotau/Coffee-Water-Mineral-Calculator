import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountSyncRouter from "./account-sync";
import scanLabelRouter from "./scan-label";
import watersRouter from "./waters";
import tasteFeedbackRouter from "./taste-feedback";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountSyncRouter);
router.use(scanLabelRouter);
router.use(watersRouter);
router.use(tasteFeedbackRouter);

export default router;
