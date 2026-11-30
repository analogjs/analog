import { fireEvent, render, screen } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import {
  createMemoryHistory,
  notFound,
  provideRouter,
} from 'tanstack-angular-router-experimental';

const MOCK_POSTS = [
  { id: 1, title: 'First Post Title', body: 'First post body content' },
  { id: 2, title: 'Second Post Title', body: 'Second post body content' },
];

const MOCK_USERS = [
  { id: 1, name: 'Leanne Graham', email: 'leanne@example.com' },
  { id: 2, name: 'Ervin Howell', email: 'ervin@example.com' },
];

vi.mock('./utils/posts', () => ({
  fetchPosts: vi.fn(async () => MOCK_POSTS),
  fetchPost: vi.fn(async ({ data }: { data: string }) => {
    const match = MOCK_POSTS.find((post) => String(post.id) === data);
    if (!match) {
      throw notFound();
    }
    return match;
  }),
}));

vi.mock('./utils/users', () => ({
  fetchUsers: vi.fn(async () => MOCK_USERS),
  fetchUser: vi.fn(async ({ data }: { data: string }) => {
    const match = MOCK_USERS.find((user) => String(user.id) === data);
    if (!match) {
      throw new Error('Failed to fetch user');
    }
    return match;
  }),
}));

vi.mock('./utils/deferred', () => ({
  personServerFn: vi.fn(async ({ data }: { data: string }) => ({
    name: data,
    randomNumber: 42,
  })),
  slowServerFn: vi.fn(async ({ data }: { data: string }) => ({
    name: data,
    randomNumber: 42,
  })),
}));

import { AppComponent } from './app.component';
import { createAppRouter } from '../router';

describe('TanStack Angular Start start-basic app', () => {
  async function renderAt(initialPath: string) {
    const router = createAppRouter({
      history: createMemoryHistory({ initialEntries: [initialPath] }),
    });
    await render(AppComponent, {
      providers: [provideRouter(router)],
    });
    return router;
  }

  it('renders the home route and top navigation', async () => {
    await renderAt('/');

    expect(await screen.findByText('Welcome Home!!!')).toBeInTheDocument();
    expect(screen.getByText('Posts')).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeInTheDocument();
    expect(screen.getByText('Pathless Layout')).toBeInTheDocument();
    expect(screen.getByText('Deferred')).toBeInTheDocument();
  });

  it('navigates between pathless nested layout routes A and B', async () => {
    await renderAt('/route-a');

    expect(await screen.findByText("I'm a layout")).toBeInTheDocument();
    expect(screen.getByText("I'm a nested layout")).toBeInTheDocument();
    expect(screen.getByText("I'm A!")).toBeInTheDocument();

    fireEvent.click(screen.getByText('Go to route B'));

    expect(await screen.findByText("I'm B!")).toBeInTheDocument();
  });

  it('loads posts, navigates to post detail and deep view, and handles missing post', async () => {
    await renderAt('/posts');

    expect(await screen.findByText('Select a post.')).toBeInTheDocument();
    expect(screen.getByText('First Post Title')).toBeInTheDocument();

    fireEvent.click(screen.getByText('First Post Title'));
    expect(
      await screen.findByText('First post body content'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText('Deep View'));
    expect(await screen.findByText('← All Posts')).toBeInTheDocument();
    expect(screen.getByText('First post body content')).toBeInTheDocument();

    fireEvent.click(screen.getByText('← All Posts'));
    expect(await screen.findByText('Non-existent Post')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Non-existent Post'));
    expect(await screen.findByText('Post not found')).toBeInTheDocument();
  });

  it('loads users, displays user detail, and shows error component for missing user', async () => {
    await renderAt('/users');

    expect(await screen.findByText('Leanne Graham')).toBeInTheDocument();
    expect(screen.getByText('view as JSON')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Leanne Graham'));
    expect(await screen.findByText('leanne@example.com')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Non-existent User'));
    expect(
      await screen.findByText('Something went wrong!'),
    ).toBeInTheDocument();
  });

  it('redirects /redirect to /posts', async () => {
    const router = await renderAt('/redirect');

    expect(await screen.findByText('Select a post.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/posts');
  });

  it('renders deferred route data and interactive counter', async () => {
    await renderAt('/deferred');

    expect(await screen.findByTestId('regular-person')).toHaveTextContent(
      'John Doe - 42',
    );
    expect(await screen.findByTestId('deferred-person')).toHaveTextContent(
      'Tanner Linsley - 42',
    );
    expect(screen.getByText('Count: 0')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Increment'));
    expect(screen.getByText('Count: 1')).toBeInTheDocument();
  });

  it('renders NotFoundComponent for unknown routes', async () => {
    await renderAt('/this-route-does-not-exist');

    expect(
      await screen.findByText('The page you are looking for does not exist.'),
    ).toBeInTheDocument();
  });
});
