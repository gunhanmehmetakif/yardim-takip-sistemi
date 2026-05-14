import { Request, Response, NextFunction } from 'express';
import * as orgAdminService from './service';
import { listOrgUsersSchema, createOrgUserSchema, updateOrgUserSchema, updatePermissionsSchema } from './schema';

export async function listUsersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listOrgUsersSchema.parse(req.query);
    const result = await orgAdminService.listUsers(req.user!, input);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createOrgUserSchema.parse(req.body);
    const user = await orgAdminService.createUser(req.user!, input);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateOrgUserSchema.parse(req.body);
    const user = await orgAdminService.updateUser(req.user!, req.params.id, input);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function deleteUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await orgAdminService.deleteUser(req.user!, req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function getPermissionsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const permissions = await orgAdminService.getPermissions(req.user!, req.params.id);
    res.json({ permissions });
  } catch (err) {
    next(err);
  }
}

export async function updatePermissionsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updatePermissionsSchema.parse(req.body);
    const permissions = await orgAdminService.updatePermissions(req.user!, req.params.id, input);
    res.json({ permissions });
  } catch (err) {
    next(err);
  }
}
