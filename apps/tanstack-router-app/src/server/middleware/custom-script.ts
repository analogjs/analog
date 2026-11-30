import { defineEventHandler } from 'h3';

export default defineEventHandler((event) => {
  if (event.path === '/customScript.js') {
    return new Response('console.log("Hello from customScript.js!")', {
      headers: {
        'Content-Type': 'application/javascript',
      },
    });
  }

  return undefined;
});
