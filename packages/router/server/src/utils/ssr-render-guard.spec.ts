// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { enterSsrRenderChain, runWithSsrRenderChain } from './ssr-render-guard';

describe('ssr-render-guard', () => {
  it('allows concurrent independent renders of the same URL', async () => {
    const renderOnce = async (url: string) => {
      const chain = enterSsrRenderChain(url);
      return runWithSsrRenderChain(chain, async () => {
        await Promise.resolve();
        return url;
      });
    };

    const results = await Promise.all([
      renderOnce('/docs/button'),
      renderOnce('/docs/button'),
    ]);

    expect(results).toEqual(['/docs/button', '/docs/button']);
  });

  it('rejects a direct self-recursive render with statusCode 508', async () => {
    const outerChain = enterSsrRenderChain('/missing');

    await expect(
      runWithSsrRenderChain(outerChain, async () => {
        await Promise.resolve();
        enterSsrRenderChain('/missing');
      }),
    ).rejects.toMatchObject({
      statusCode: 508,
      message: expect.stringContaining('/missing -> /missing'),
    });
  });

  it('rejects an indirect circular render chain (A -> B -> A)', async () => {
    const first = enterSsrRenderChain('/docs/button');

    await expect(
      runWithSsrRenderChain(first, async () => {
        const second = enterSsrRenderChain('/api/github-info');
        await runWithSsrRenderChain(second, async () => {
          await Promise.resolve();
          enterSsrRenderChain('/api/github-info');
        });
      }),
    ).rejects.toMatchObject({
      statusCode: 508,
      message: expect.stringContaining(
        '/docs/button -> /api/github-info -> /api/github-info',
      ),
    });
  });

  it('rejects deeply nested non-repeating SSR chains beyond the depth cap', async () => {
    const first = enterSsrRenderChain('/one');

    await expect(
      runWithSsrRenderChain(first, async () => {
        const second = enterSsrRenderChain('/two');
        await runWithSsrRenderChain(second, async () => {
          enterSsrRenderChain('/three');
        });
      }),
    ).rejects.toMatchObject({
      statusCode: 508,
      message: expect.stringContaining('/one -> /two -> /three'),
    });
  });

  it('normalizes full URLs and strips hashes when detecting cycles', async () => {
    const first = enterSsrRenderChain('http://localhost:3000/page?tab=1#top');

    await expect(
      runWithSsrRenderChain(first, async () => {
        enterSsrRenderChain('/page?tab=1');
      }),
    ).rejects.toMatchObject({ statusCode: 508 });
  });
});
