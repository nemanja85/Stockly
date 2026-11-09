import { Router } from 'express';

export const productsRouter = Router();

productsRouter.get('/', (_request, response) => {
  response.json({
    data: [],
  });
});


