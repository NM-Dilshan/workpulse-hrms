import type { RequestHandler, Request } from "express";
import * as service from "../services/employee.service";
import {
  createBody,
  editBody,
  listQuery,
  employeeId,
  empty,
  parse,
} from "../validators/employee.validator";
import { currentUser } from "../middleware/authenticate";

function actionId(req: Request) {
  const id = employeeId(req.params.id);
  parse(empty, req.body);
  return id;
}
export const create: RequestHandler = async (req, res) => {
  const data = await service.create(parse(createBody, req.body));
  res
    .status(201)
    .json({ success: true, message: "Employee created successfully", data });
};
export const list: RequestHandler = async (req, res) => {
  res.json({
    success: true,
    data: await service.list(parse(listQuery, req.query)),
  });
};
export const get: RequestHandler = async (req, res) => {
  const employee = await service.get(employeeId(req.params.id));
  res.json({ success: true, data: { employee } });
};
export const edit: RequestHandler = async (req, res) => {
  const employee = await service.edit(
    employeeId(req.params.id),
    parse(editBody, req.body),
  );
  res.json({
    success: true,
    message: "Employee updated successfully",
    data: { employee },
  });
};
export function setActive(active: boolean): RequestHandler {
  return async (req, res) => {
    const employee = await service.setActive(
      actionId(req),
      active,
      currentUser(req).id,
    );
    const message = active
      ? "Employee reactivated successfully"
      : "Employee deactivated successfully";
    res.json({ success: true, message, data: { employee } });
  };
}
export const reset: RequestHandler = async (req, res) => {
  const data = await service.resetPassword(actionId(req));
  res.json({
    success: true,
    message: "Temporary password generated successfully",
    data,
  });
};
export const departments: RequestHandler = async (_req, res) => {
  res.json({
    success: true,
    data: { departments: await service.departments() },
  });
};
export const summary: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await service.summary() });
};
