import { Request, Response, NextFunction } from 'express';
import * as usersService from './service';
import { updateProfileSchema, changePasswordSchema } from './schema';

export async function getMeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.getMe(req.user!.sub);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function updateProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateProfileSchema.parse(req.body);
    const user = await usersService.updateProfile(req.user!.sub, input);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = changePasswordSchema.parse(req.body);
    await usersService.changePassword(req.user!.sub, input);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
