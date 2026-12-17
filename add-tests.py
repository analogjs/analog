import re

path = 'packages/router/signals/src/signals-router.spec.ts'
with open(path, 'r') as f:
    content = f.read()

tests = """
  it('lets error boundaries catch child errors when the parent route is reused', async () => {
    @Component({
      standalone: true,
      selector: 'app-error',
      template: 'Error: {{ error()?.message }}',
    })
    class ErrorCmp {
      error = input<Error>();
    }

    @Component({
      standalone: true,
      selector: 'app-parent',
      imports: [RouterOutlet],
      template: 'Parent: <router-outlet />',
    })
    class ParentCmp {}

    @Component({
      standalone: true,
      selector: 'app-child',
      template: 'Child',
    })
    class ChildCmp {
      constructor() {
        if (inject(ActivatedRoute).snapshot.params['id'] === 'bad') {
          throw new Error('Bad child');
        }
      }
    }

    const { fixture, router } = await setup(
      [
        {
          path: 'parent',
          component: ParentCmp,
          errorComponent: ErrorCmp,
          children: [
            { path: ':id', component: ChildCmp }
          ]
        }
      ],
      [withErrorBoundaries()]
    );

    // Initial successful navigation
    expect(await router.navigateByUrl('/parent/good')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Parent: Child');

    // Re-use parent, child throws
    expect(await router.navigateByUrl('/parent/bad')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Parent: Error: Bad child');
  });

  it('only sets the error input on error components that declare it', async () => {
    @Component({
      standalone: true,
      selector: 'app-error-no-input',
      template: 'Error caught',
    })
    class ErrorCmpNoInput {}

    @Component({
      standalone: true,
      selector: 'app-throws',
      template: '',
    })
    class ThrowsCmp {
      constructor() {
        throw new Error('Throws!');
      }
    }

    const { fixture, router } = await setup(
      [
        {
          path: 'throws',
          component: ThrowsCmp,
          errorComponent: ErrorCmpNoInput,
        }
      ],
      [withErrorBoundaries()]
    );

    expect(await router.navigateByUrl('/throws')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Error caught');
  });
"""

content = re.sub(r'  \}\);\n\}\);\n?$', tests + '  });\n});\n', content)

with open(path, 'w') as f:
    f.write(content)
