import {
  EnvironmentInjector,
  ErrorDetails,
  inject,
  reflectComponentType,
  runInInjectionContext,
  Type,
  untracked,
} from '@angular/core';

import type { RouterOutlet } from '../directives';
import { ActivatedRoute, RedirectCommand } from '../models';
import { Router } from '../router';
import type { ErrorBoundaryHandlerImpl } from '../tokens';

export interface ErrorBoundaryOptions {
  defaultErrorComponent?: Type<unknown>;
  onError?: (error: Error, details?: ErrorDetails) => void;
}

function unwrapRedirectCommand(
  error: unknown,
  seen = new Set<unknown>(),
): RedirectCommand | null {
  if (error instanceof RedirectCommand) return error;
  if (error && typeof error === 'object' && 'cause' in error) {
    if (seen.has(error)) return null;
    seen.add(error);
    return unwrapRedirectCommand((error as { cause: unknown }).cause, seen);
  }
  return null;
}

function triggerRedirectIfCommand(error: unknown, router: Router): boolean {
  const redirect = unwrapRedirectCommand(error);
  if (redirect === null) return false;
  void router.navigateByUrl(
    redirect.redirectTo,
    redirect.navigationBehaviorOptions,
  );
  return true;
}

function declaresErrorInput(component: Type<unknown>): boolean {
  return (
    reflectComponentType(component)?.inputs.some(
      ({ templateName }) => templateName === 'error',
    ) ?? false
  );
}

export function createErrorBoundaryHandler(
  options: ErrorBoundaryOptions = {},
): ErrorBoundaryHandlerImpl {
  const router = inject(Router);
  const rootInjector = inject(EnvironmentInjector);

  return {
    handleError(
      error: Error,
      details: ErrorDetails | undefined,
      outlet: RouterOutlet,
      route: ActivatedRoute,
      environmentInjector: EnvironmentInjector,
    ): void {
      untracked(() => {
        const isRedirect = triggerRedirectIfCommand(error, router);
        const errorComponent =
          route.snapshot.route?.errorComponent ?? options.defaultErrorComponent;

        if (!errorComponent && !isRedirect) {
          throw error;
        }

        if (options.onError) {
          runInInjectionContext(rootInjector, () =>
            options.onError!(error, details),
          );
        }

        if (!errorComponent) {
          return;
        }

        outlet.destroyActivatedComponent();
        outlet.isErrorComponentActive = true;
        const componentRef = outlet.activateComponent(
          errorComponent,
          route,
          environmentInjector,
          (errorFromErrorComponent: Error) => {
            // Errors thrown by the error component itself are not caught again to avoid infinite loops.
            throw errorFromErrorComponent;
          },
        );

        // The `error` input is optional. Only set it when the error component declares it, since
        // `setInput` reports an unknown input otherwise.
        if (declaresErrorInput(errorComponent)) {
          componentRef.setInput('error', error);
        }
      });
    },
  };
}
