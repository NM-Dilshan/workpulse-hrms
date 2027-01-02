import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { protect, currentUser } from "../middleware/authenticate";
import * as controller from "../controllers/employee.controller";
import { empty, parse } from "../validators/employee.validator";
export function employeeRoutes() {
  const router = Router();
  router.use(...protect("ADMIN"));
  router.use((req, _res, next) => {
    if (req.method !== "GET" || req.path !== "/") parse(empty, req.query);
    next();
  });
  router.get("/", controller.list);
  router.post("/", controller.create);
  router.get("/summary", controller.summary);
  router.get("/departments", controller.departments);
  router.get("/:id", controller.get);
  router.patch("/:id", controller.edit);
  router.patch("/:id/deactivate", controller.setActive(false));
  router.patch("/:id/reactivate", controller.setActive(true));
  router.post(
    "/:id/reset-password",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 10,
      keyGenerator: (req) => currentUser(req).id,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      message: {
        success: false,
        message: "Too many password resets. Please try again later.",
      },
    }),
    controller.reset,
  );
  return router;
}
