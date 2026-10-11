import { Request, Response } from 'express';

export const getTestData = async (req: Request, res: Response) => {
  res.json({ message: 'This is test data from the backend' });
};
