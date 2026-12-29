# Neon Integration with Analog

[Neon](https://neon.com) is a serverless Postgres database with instant database branching, autoscaling, and a low-latency HTTP/WebSocket driver that works across Node.js, serverless, and edge deployments.

Neon pairs well with Analog's [API routes](/docs/features/api/overview), [server-side data fetching](/docs/features/data-fetching/server-side-data-fetching), and [server functions](/docs/features/data-fetching/server-functions), because all database queries stay on the server and never reach the browser bundle.

## Step 1: Create a Neon Database

1. Sign in to the [Neon Console](https://console.neon.tech) and create a project.
2. Open the **Connect** modal for your project and copy the Postgres connection string.
3. Add the connection string to your local `.env` file at the root of your Analog workspace:

```shell
# .env
DATABASE_URL="postgresql://<user>:<password>@<endpoint-host>/<database>?sslmode=require"
```

:::warning
Keep `.env` out of version control and never prefix database credentials with `VITE_`. Vite exposes `VITE_`-prefixed variables to client bundles, whereas `DATABASE_URL` must remain server-only.
:::

## Step 2: Install the Neon Serverless Driver

Install [`@neondatabase/serverless`](https://neon.com/docs/serverless/serverless-driver), which sends queries over HTTP by default and works across Nitro's Node.js, serverless, and edge presets without managing TCP connection pools.

<Tabs groupId="package-manager">
  <TabItem value="npm">

```shell
npm install @neondatabase/serverless
```

  </TabItem>

  <TabItem label="yarn" value="yarn">

```shell
yarn add @neondatabase/serverless
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm add @neondatabase/serverless
```

  </TabItem>
</Tabs>

## Step 3: Create a Database Helper

Create a small server-only helper module that reads `DATABASE_URL` and returns a Neon SQL query function:

```ts
// src/server/db.ts
import { neon } from '@neondatabase/serverless';

export function getSql() {
  const databaseUrl = process.env['DATABASE_URL'];

  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  return neon(databaseUrl);
}
```

Reading `process.env['DATABASE_URL']` inside `getSql()` rather than at module evaluation time ensures the connection string is resolved per request on serverless and edge runtimes that inject environment variables at runtime.

:::note
Only import `src/server/db.ts` from server routes (`src/server/`), `.server.ts` files (page loaders and server functions), or server-only services.
:::

## Step 4: Query Neon from Analog

Suppose your Neon database has a `todos` table created via the Neon SQL Editor or a migration tool:

```text
CREATE TABLE IF NOT EXISTS todos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE
);
```

Tagged template expressions (`sql\`...\``) automatically parameterize interpolated values, protecting against SQL injection.

### In an API Route

Query and mutate data directly inside [API routes](/docs/features/api/overview):

```ts
// src/server/routes/api/v1/todos.get.ts
import { defineEventHandler } from 'h3';
import { getSql } from '../../../db';

export default defineEventHandler(async () => {
  const sql = getSql();
  return sql`SELECT id, title, completed FROM todos ORDER BY id DESC`;
});
```

```ts
// src/server/routes/api/v1/todos.post.ts
import { createError, defineEventHandler, readBody } from 'h3';
import { getSql } from '../../../db';

export default defineEventHandler(async (event) => {
  const body = await readBody<{ title?: string }>(event);
  const title = body?.title?.trim();

  if (!title) {
    throw createError({ statusCode: 400, statusMessage: 'Title is required' });
  }

  const sql = getSql();
  const [todo] = await sql`
    INSERT INTO todos (title)
    VALUES (${title})
    RETURNING id, title, completed
  `;

  return todo;
});
```

### In Server-Side Data Fetching (`load`)

Fetch data before the page renders using a co-located `.server.ts` [page loader](/docs/features/data-fetching/server-side-data-fetching):

```ts
// src/app/pages/todos.server.ts
import { getSql } from '../../server/db';

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

export const load = async () => {
  const sql = getSql();
  const todos = (await sql`
    SELECT id, title, completed FROM todos ORDER BY id DESC
  `) as Todo[];

  return { todos };
};
```

```ts
// src/app/pages/todos.page.ts
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { injectLoad } from '@analogjs/router';

import { load } from './todos.server';

@Component({
  template: `
    <h1>Todos</h1>
    <ul>
      @for (todo of data().todos; track todo.id) {
        <li>{{ todo.title }}</li>
      }
    </ul>
  `,
})
export default class TodosPage {
  readonly data = toSignal(injectLoad<typeof load>(), { requireSync: true });
}
```

### In Server Functions

For typed reads and writes callable from any component, define [server functions](/docs/features/data-fetching/server-functions) in a `.server.ts` file:

```ts
// src/app/server-fns/todos.server.ts
import { serverFn } from '@analogjs/router/server';
import { getSql } from '../../server/db';

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
}

export const listTodos = serverFn(async () => {
  const sql = getSql();
  return (await sql`
    SELECT id, title, completed FROM todos ORDER BY id DESC
  `) as Todo[];
});
```

Call the server function from a component using `injectServerFn`:

```ts
// src/app/components/todo-list.component.ts
import { Component } from '@angular/core';
import { injectServerFn } from '@analogjs/router';

import { listTodos } from '../server-fns/todos.server';

@Component({
  selector: 'app-todo-list',
  template: `
    @if (todos.value(); as items) {
      <ul>
        @for (todo of items; track todo.id) {
          <li>{{ todo.title }}</li>
        }
      </ul>
    } @else if (todos.isLoading()) {
      <p>Loading todos...</p>
    }
  `,
})
export class TodoListComponent {
  protected readonly todos = injectServerFn(listTodos);
}
```

## Using Neon with Drizzle ORM

For schema definitions, migrations, and a typed query builder, pair `@neondatabase/serverless` with [Drizzle ORM](https://orm.drizzle.team/docs/connect-neon):

<Tabs groupId="package-manager">
  <TabItem value="npm">

```shell
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit
```

  </TabItem>

  <TabItem label="yarn" value="yarn">

```shell
yarn add drizzle-orm @neondatabase/serverless
yarn add -D drizzle-kit
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm add drizzle-orm @neondatabase/serverless
pnpm add -D drizzle-kit
```

  </TabItem>
</Tabs>

Define your schema and create a Drizzle client over Neon's HTTP adapter:

```ts
// src/server/db/schema.ts
import { boolean, pgTable, serial, text } from 'drizzle-orm/pg-core';

export const todos = pgTable('todos', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  completed: boolean('completed').notNull().default(false),
});
```

```ts
// src/server/db/index.ts
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export function getDb() {
  const databaseUrl = process.env['DATABASE_URL'];

  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  return drizzle(databaseUrl, { schema });
}
```

You can then query `getDb().select().from(todos)` from any API route, `.server.ts` loader, or server function.

:::note
When running schema migrations with Drizzle Kit (or Prisma), point your migration command at Neon's **direct** (non-pooled) connection string, and use the **pooled** connection string for runtime queries in production.
:::

## Deployment and Branching Tips

- **Serverless and edge runtimes:** The `neon()` HTTP driver works out of the box with Analog's Nitro [deployment presets](/docs/features/deployment/overview) (Vercel, Netlify, Cloudflare Workers, Node.js, and more). Set `DATABASE_URL` in your hosting provider's environment variables.
- **Interactive transactions:** If you need multi-statement interactive transactions or `node-postgres` (`pg`) session compatibility, use `Pool` or `Client` from `@neondatabase/serverless` over WebSockets instead of the HTTP `neon()` helper.
- **Database branching:** Create isolated Neon [branches](https://neon.com/docs/introduction/branching) for local development or pull-request preview deployments so schema changes and test data stay separated from production.

## Resources

- [Neon Documentation](https://neon.com/docs)
- [Neon Serverless Driver](https://neon.com/docs/serverless/serverless-driver)
- [Neon Database Branching](https://neon.com/docs/introduction/branching)
- [Drizzle ORM with Neon](https://orm.drizzle.team/docs/connect-neon)
