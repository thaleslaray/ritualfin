export const registrado: { handler?: (req: Request) => Promise<Response> } = {};
export const serve = (handler: (req: Request) => Promise<Response>) => { registrado.handler = handler; };
