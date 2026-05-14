import { Request, Response, NextFunction } from 'express';
import * as superAdminService from './service';
import { listUsersSchema, updateUserSchema } from './schema';

export async function listUsersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listUsersSchema.parse(req.query);
    const result = await superAdminService.listUsers(input);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateUserSchema.parse(req.body);
    const user = await superAdminService.updateUser(req.params.id, input);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function deleteUserHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await superAdminService.deleteUser(req.params.id, req.user!.sub);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function toggleActivationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await superAdminService.toggleActivation(req.params.id, req.user!.sub);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
