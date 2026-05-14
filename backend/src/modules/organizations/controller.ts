import { Request, Response, NextFunction } from 'express';
import * as orgService from './service';
import { createOrgSchema, updateOrgSchema, listOrgSchema, createOrgAdminSchema } from './schema';

export async function getOrgHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const org = await orgService.getOrganization(req.params.id);
    res.json({ organization: org });
  } catch (err) {
    next(err);
  }
}

export async function listOrgsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = listOrgSchema.parse(req.query);
    const result = await orgService.listOrganizations(input);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createOrgHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createOrgSchema.parse(req.body);
    const org = await orgService.createOrganization(input);
    res.status(201).json({ organization: org });
  } catch (err) {
    next(err);
  }
}

export async function updateOrgHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = updateOrgSchema.parse(req.body);
    const org = await orgService.updateOrganization(req.params.id, input);
    res.json({ organization: org });
  } catch (err) {
    next(err);
  }
}

export async function deleteOrgHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await orgService.deleteOrganization(req.params.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function createOrgAdminHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createOrgAdminSchema.parse(req.body);
    const user = await orgService.createOrgAdmin(req.params.id, input);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function listOrgUsersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const users = await orgService.listOrgUsers(req.params.id);
    res.json({ users });
  } catch (err) {
    next(err);
  }
}
