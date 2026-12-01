import { createFileRoute } from '@analogjs/tanstack-angular-router';

export const Route = createFileRoute('/customScript.js')({
  server: {
    handlers: {
      GET: () => {
        return new Response('console.log("Hello from customScript.js!")', {
          headers: {
            'Content-Type': 'application/javascript',
          },
        });
      },
    },
  },
});
