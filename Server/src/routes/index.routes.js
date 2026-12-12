import express, { Router } from "express";
import notifications from "./notifications.routes";
import cRequests from "./request.routes";
import groups from "./group.routes";
import users from "./user.routes";
//import admins from "./admin.routes";
import stats from "./stats.routes";
import workers from "./worker.routes";
import payment from './payment.routes';
import zones from "./zone.routes";
import reports from "./report.routes";
import mipymes from "./mipyme.routes";
import ia from "./ia.routes";

const router = Router();
router.use(cRequests);
router.use(notifications);
router.use(payment);
router.use(groups);
router.use(users);
//router.use(admins);
router.use(stats);
router.use(workers);
router.use(zones);
router.use(reports);
router.use(mipymes);
router.use(ia);

export default router;
