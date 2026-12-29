import { Router, type IRouter } from "express";
import healthRouter from "./health";
import accountSyncRouter from "./account-sync";
import scanLabelRouter from "./scan-label";
import watersRouter from "./waters";
import tasteFeedbackRouter from "./taste-feedback";
import watersAdminRouter from "./waters-admin";
import labRouter from "./lab";

const router: IRouter = Router();

router.use(healthRouter);
router.use(accountSyncRouter);
router.use(scanLabelRouter);
router.use(watersRouter);
router.use(tasteFeedbackRouter);
router.use(watersAdminRouter);
router.use(labRouter);

export default router;
