import { describe, it, expect } from 'vitest';
import { transformSync } from 'oxc-transform';
import { jitTransform } from './jit-transform';

function transform(code: string): string {
  return jitTransform(code, 'test.ts').code;
}

describe('JIT Transform', () => {
  describe('Inherited constructors', () => {
    const delegate = 'constructor() { super(...arguments); }';

    it.each([
      ['a field', 'class A extends B { x = 1 }'],
      ['a TypeScript private field', 'class A extends B { private x = 1 }'],
      ['a computed field', 'class A extends B { [key] = 1 }'],
      ['a class expression', 'const A = class extends B { x = 1 };'],
      [
        'a decorator right after the brace',
        '@Directive()\nclass A extends B {@Input() x = 1}',
      ],
    ])('adds a delegating constructor to a subclass with %s', (_, code) => {
      expect(transform(code)).toContain(delegate);
    });

    it.each([
      ['has no superclass', 'class A { x = 1 }'],
      [
        'declares a constructor',
        'class A extends B { x = 1; constructor() { super(); } }',
      ],
      ['has only static fields', 'class A extends B { static x = 1 }'],
      [
        'has no field initializer',
        'class A extends B { x: string; declare y: string }',
      ],
      ['has only #private fields', 'class A extends B { #x = 1 }'],
      ['is declared ambiently', 'declare class A extends B { readonly x = 1 }'],
      [
        'is in a declared namespace',
        'declare namespace N { namespace O { class A extends B { readonly x = 1 } } }',
      ],
      [
        'is in a global augmentation',
        'declare global { class A extends B { readonly x = 1 } }',
      ],
    ])('leaves a class that %s unchanged', (_, code) => {
      expect(transform(code)).toBe(code);
    });

    it.each([
      [
        'component providers',
        '@Component({ providers: [{ provide: S, useClass: class extends S { x = 1 } }] })\nclass A {}',
      ],
      [
        'an injectable factory',
        '@Injectable({ useFactory: () => new (class extends B { x = 1 })() })\nclass A {}',
      ],
      [
        'an input transform',
        '@Directive()\nclass A { @Input({ transform: () => class extends B { x = 1 } }) y: unknown; }',
      ],
    ])('stays valid TypeScript with a class expression in %s', (_, code) => {
      expect(transformSync('test.ts', transform(code)).errors).toEqual([]);
    });
  });

  describe('Decorator Conversion', () => {
    it('converts @Component to static decorators array', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'app-test', template: '<p>hi</p>' })
        export class TestComponent {}
      `);

      expect(result).not.toMatch(/@Component/);
      expect(result).toContain('TestComponent.decorators');
      expect(result).toContain('type: Component');
      expect(result).toContain("selector: 'app-test'");
    });

    it('converts @Directive to static decorators array', () => {
      const result = transform(`
        import { Directive } from '@angular/core';
        @Directive({ selector: '[appTest]' })
        export class TestDirective {}
      `);

      expect(result).not.toMatch(/@Directive/);
      expect(result).toContain('TestDirective.decorators');
      expect(result).toContain('type: Directive');
    });

    it('converts @Pipe to static decorators array', () => {
      const result = transform(`
        import { Pipe } from '@angular/core';
        @Pipe({ name: 'myPipe' })
        export class MyPipe { transform(v: string) { return v; } }
      `);

      expect(result).not.toMatch(/@Pipe/);
      expect(result).toContain('MyPipe.decorators');
      expect(result).toContain('type: Pipe');
    });

    it('applies @Injectable as a call (no ɵcompileInjectable JIT entry point)', () => {
      const result = transform(`
        import { Injectable } from '@angular/core';
        @Injectable({ providedIn: 'root' })
        export class MyService {}
      `);

      // Angular's decorator function self-registers ɵprov when applied
      expect(result).toContain(
        "Injectable({ providedIn: 'root' })(MyService);",
      );
      expect(result).not.toContain('MyService.decorators');
    });

    it('preserves non-Angular decorators', () => {
      const result = transform(`
        import { SomeDecorator } from 'somewhere';
        @SomeDecorator()
        export class X {}
      `);

      expect(result).toContain('@SomeDecorator');
      expect(result).not.toContain('X.decorators');
    });

    it('removes @Input decorators from source', () => {
      const result = transform(`
        import { Component, Input } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Input()
          name = '';
        }
      `);

      expect(result).not.toMatch(/@Input/);
      expect(result).toContain('X.propDecorators');
      expect(result).toContain("name = ''");
    });

    it('removes @Output decorators from source', () => {
      const result = transform(`
        import { Component, Output, EventEmitter } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Output()
          clicked = new EventEmitter<void>();
        }
      `);

      expect(result).not.toMatch(/@Output/);
      expect(result).toContain('X.propDecorators');
      expect(result).toContain('new EventEmitter');
    });

    it('removes multiple member decorators from source', () => {
      const result = transform(`
        import { Component, Input, Output, EventEmitter } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Input() label = '';
          @Input() size: 'small' | 'large' = 'small';
          @Output() clicked = new EventEmitter();
        }
      `);

      expect(result).not.toMatch(/@Input/);
      expect(result).not.toMatch(/@Output/);
      expect(result).toContain("label = ''");
      expect(result).toContain('new EventEmitter');
    });

    it('removes @ViewChild and @ContentChild decorators from source', () => {
      const result = transform(`
        import { Component, ViewChild, ContentChild, ElementRef } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @ViewChild('ref') myRef!: ElementRef;
          @ContentChild('item') myItem!: ElementRef;
        }
      `);

      expect(result).not.toMatch(/@ViewChild/);
      expect(result).not.toMatch(/@ContentChild/);
      expect(result).toContain('type: ViewChild');
      expect(result).toContain('type: ContentChild');
    });

    it("keeps member decorators that are not Angular's", () => {
      const result = transform(`
        import { Component, HostListener, Input } from '@angular/core';
        import { Confirm, Tagged } from './decorators';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Input() @Tagged() name = '';
          @HostListener('click') @Confirm('sure?') remove() {}
        }
      `);

      expect(result).toMatch(/@Tagged\(\)\s+name = ''/);
      expect(result).toMatch(/@Confirm\('sure\?'\)\s+remove\(\)/);
      expect(result).not.toMatch(/@Input|@HostListener/);
      expect(result).toContain('type: Input');
      expect(result).toContain('type: HostListener');
      expect(result).not.toMatch(/type: (Tagged|Confirm)/);
    });
  });

  describe('Constructor DI', () => {
    it('emits ctorParameters for constructor injection', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        class MyService {}
        @Component({ selector: 'x', template: '' })
        export class X { constructor(private svc: MyService) {} }
      `);

      expect(result).toContain('X.ctorParameters');
      expect(result).toContain('type: MyService');
    });

    it('emits ctorParameters with @Inject decorator and removes it from source', () => {
      const result = transform(`
        import { Component, Inject } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { constructor(@Inject('TOKEN') private val: string) {} }
      `);

      expect(result).toContain('X.ctorParameters');
      expect(result).toContain('type: Inject');
      expect(result).not.toMatch(/@Inject/);
    });

    it('emits ctorParameters with @Optional and removes it from source', () => {
      const result = transform(`
        import { Component, Optional } from '@angular/core';
        class Svc {}
        @Component({ selector: 'x', template: '' })
        export class X { constructor(@Optional() private svc: Svc) {} }
      `);

      expect(result).toContain('X.ctorParameters');
      expect(result).toContain('type: Optional');
      expect(result).not.toMatch(/@Optional/);
    });

    it('does not emit ctorParameters for empty constructor', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { constructor() {} }
      `);

      expect(result).not.toContain('ctorParameters');
    });
  });

  describe('Signal API Downleveling', () => {
    it('downlevels input() to propDecorators', () => {
      const result = transform(`
        import { Component, input } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { name = input<string>(); }
      `);

      expect(result).toContain('X.propDecorators');
      expect(result).toContain('type: Input');
      expect(result).toContain('isSignal: true');
    });

    it('downlevels input.required() with required flag', () => {
      const result = transform(`
        import { Component, input } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { id = input.required<number>(); }
      `);

      expect(result).toContain('X.propDecorators');
      expect(result).toContain('required: true');
    });

    it('drops transform from input() metadata so it does not run twice', () => {
      const result = transform(`
        import { Component, input, numberAttribute } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { size = input(0, { transform: numberAttribute }); }
      `);

      // The signal already applies the transform; forwarding it to the
      // @Input decorator would make Angular's runtime call it a second time.
      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators).not.toContain('transform');
      expect(propDecorators).toContain('isSignal: true');
      expect(propDecorators).toContain('required: false');
    });

    it('drops transform from input.required() metadata', () => {
      const result = transform(`
        import { Component, input, booleanAttribute } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { open = input.required({ transform: booleanAttribute }); }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators).not.toContain('transform');
      expect(propDecorators).toContain('required: true');
    });

    it('downlevels model() to Input + Output on the same field', () => {
      const result = transform(`
        import { Component, model } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { value = model(0); }
      `);

      expect(result).toContain('X.propDecorators');
      expect(result).toContain('type: Input');
      expect(result).toContain('type: Output');
      // Both decorators must be under the class field name, not a synthetic
      // `valueChange` key — the runtime reads `instance[field]` for the
      // emitter on the model signal.
      expect(result).toMatch(
        /value:\s*\[[\s\S]*?type:\s*Input[\s\S]*?type:\s*Output/,
      );
      expect(result).toContain(`'valueChange'`);
      expect(result).toContain(`alias: 'value'`);
      expect(result).toContain('required: false');
    });

    it('downlevels model.required() with required: true', () => {
      const result = transform(`
        import { Component, model } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { value = model.required<number>(); }
      `);

      expect(result).toContain('type: Input');
      expect(result).toContain('required: true');
      expect(result).toContain(`'valueChange'`);
    });

    it('downlevels model() with alias on both Input and Change', () => {
      const result = transform(`
        import { Component, model } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { value = model('seed', { alias: 'publicName' }); }
      `);

      expect(result).toContain(`alias: 'publicName'`);
      expect(result).toContain(`'publicNameChange'`);
      // Should not leak the property name when an alias is given.
      expect(result).not.toContain(`'valueChange'`);
    });

    it('downlevels model.required() with alias', () => {
      const result = transform(`
        import { Component, model } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { value = model.required<number>({ alias: 'publicName' }); }
      `);

      expect(result).toContain(`alias: 'publicName'`);
      expect(result).toContain(`'publicNameChange'`);
      expect(result).toContain('required: true');
    });

    it('downlevels output() to propDecorators', () => {
      const result = transform(`
        import { Component, output } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { clicked = output<void>(); }
      `);

      expect(result).toContain('X.propDecorators');
      expect(result).toContain('type: Output');
    });

    it('downlevels output() with alias', () => {
      const result = transform(`
        import { Component, output } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { c = output({alias: 'cPublic'}); }
      `);

      expect(result).toContain(`'cPublic'`);
    });

    it('downlevels outputFromObservable() reading options from args[1]', () => {
      const result = transform(`
        import { Component, outputFromObservable } from '@angular/core';
        import { of } from 'rxjs';
        @Component({ selector: 'x', template: '' })
        export class X {
          ready = outputFromObservable(of(1), { alias: 'readyPublic' });
        }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators).toContain('type: Output');
      expect(propDecorators).toContain(`'readyPublic'`);
    });

    it('escapes single quotes in output alias strings', () => {
      const result = transform(`
        import { Component, output } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { c = output({alias: "tricky'name"}); }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators).toContain(`'tricky\\'name'`);
    });

    it('downlevels viewChild() to propDecorators', () => {
      const result = transform(`
        import { Component, viewChild } from '@angular/core';
        @Component({ selector: 'x', template: '<input #ref />' })
        export class X { myRef = viewChild('ref'); }
      `);

      expect(result).toContain('X.propDecorators');
      expect(result).toContain('type: ViewChild');
      // Signal queries must carry `isSignal: true` so the JIT compiler
      // wires them through the signal query infrastructure (NG0951).
      expect(result).toContain('isSignal: true');
    });

    it('downlevels viewChild.required() with isSignal so the signal resolves', () => {
      const result = transform(`
        import { Component, viewChild, ElementRef } from '@angular/core';
        @Component({ selector: 'x', template: '<div #ref></div>' })
        export class X { trigger = viewChild.required<ElementRef>('ref'); }
      `);

      expect(result).toContain('type: ViewChild');
      expect(result).toMatch(/args: \['ref', \{isSignal: true\}\]/);
    });

    it('downlevels viewChild() with read option, spreading existing options', () => {
      const result = transform(`
        import { Component, viewChild, ElementRef } from '@angular/core';
        @Component({ selector: 'x', template: '<div #ref></div>' })
        export class X { ref = viewChild('ref', { read: ElementRef }); }
      `);

      expect(result).toContain('type: ViewChild');
      expect(result).toContain('{ read: ElementRef }');
      expect(result).toContain('isSignal: true');
    });

    it('downlevels contentChildren() to propDecorators', () => {
      const result = transform(`
        import { Component, contentChildren } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X { items = contentChildren('item'); }
      `);

      expect(result).toContain('type: ContentChildren');
      expect(result).toContain('isSignal: true');
    });

    it('skips signal downleveling when @Input already decorates the field', () => {
      const result = transform(`
        import { Component, Input, input } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Input() name = input<string>();
        }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      // Only one Input entry — the explicit decorator wins.
      expect(propDecorators.match(/type:\s*Input/g)?.length).toBe(1);
      expect(propDecorators).not.toContain('isSignal: true');
    });

    it('skips model downleveling when @Input or @Output already decorates the field', () => {
      const result = transform(`
        import { Component, Input, model } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {
          @Input() value = model(0);
        }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators.match(/type:\s*Input/g)?.length).toBe(1);
      expect(propDecorators).not.toContain('type: Output');
    });

    it('skips signal-query downleveling when @ViewChild already decorates the field', () => {
      const result = transform(`
        import { Component, ViewChild, viewChild, ElementRef } from '@angular/core';
        @Component({ selector: 'x', template: '<div #ref></div>' })
        export class X {
          @ViewChild('ref') ref = viewChild<ElementRef>('ref');
        }
      `);

      const propDecorators = result.slice(result.indexOf('X.propDecorators'));
      expect(propDecorators.match(/type:\s*ViewChild/g)?.length).toBe(1);
      expect(propDecorators).not.toContain('isSignal: true');
    });
  });

  describe('External Resources', () => {
    it('converts templateUrl to ESM import', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', templateUrl: './test.html' })
        export class X {}
      `);

      expect(result).toContain("import _jit_tpl_0 from './test.html?raw'");
      expect(result).toContain('template: _jit_tpl_0');
      expect(result).not.toContain('templateUrl');
    });

    it('converts styleUrl to ESM import', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '', styleUrl: './test.scss' })
        export class X {}
      `);

      expect(result).toContain("import _jit_style_0 from './test.scss?inline'");
      expect(result).toContain('styles: [_jit_style_0]');
      expect(result).not.toContain('styleUrl');
    });

    it('converts styleUrls array to ESM imports', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '', styleUrls: ['./a.css', './b.scss'] })
        export class X {}
      `);

      expect(result).toContain("import _jit_style_0 from './a.css?inline'");
      expect(result).toContain("import _jit_style_1 from './b.scss?inline'");
      expect(result).toContain('styles: [_jit_style_0, _jit_style_1]');
      expect(result).not.toContain('styleUrls');
    });

    it('converts both templateUrl and styleUrl together', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', templateUrl: './x.html', styleUrl: './x.scss' })
        export class X {}
      `);

      expect(result).toContain("import _jit_tpl_0 from './x.html?raw'");
      expect(result).toContain("import _jit_style_1 from './x.scss?inline'");
      expect(result).toContain('template: _jit_tpl_0');
      expect(result).toContain('styles: [_jit_style_1]');
    });

    it('preserves inline template and styles', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '<p>hi</p>', styles: [':host { color: red }'] })
        export class X {}
      `);

      expect(result).toContain("template: '<p>hi</p>'");
      expect(result).toContain("styles: [':host { color: red }']");
      expect(result).not.toContain('_jit_tpl_');
      expect(result).not.toContain('_jit_style_');
    });
  });

  describe('No AOT Metadata', () => {
    it('does NOT emit ɵcmp', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '<p>{{ title }}</p>' })
        export class X { title = 'hello'; }
      `);

      expect(result).not.toContain('ɵcmp');
      expect(result).not.toContain('ɵɵdefineComponent');
    });

    it('does NOT inject i0 import', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {}
      `);

      expect(result).not.toContain('import * as i0');
    });
  });

  describe('Edge Cases', () => {
    it('handles nested components in function scopes', () => {
      const result = transform(`
        import { Component } from '@angular/core';
        function it(desc: string, fn: () => void) {}
        it('test', () => {
          @Component({ selector: 'x', template: '' })
          class TestComponent {}
        });
      `);

      expect(result).toContain('TestComponent.decorators');
    });

    it('generates source map', () => {
      const result = jitTransform(
        `
        import { Component } from '@angular/core';
        @Component({ selector: 'x', template: '' })
        export class X {}
      `,
        'test.ts',
      );

      expect(result.map).toBeDefined();
      expect(result.map.version).toBe(3);
    });

    it('returns unchanged code for non-Angular files', () => {
      const code = `export class PlainClass { value = 42; }`;
      const result = jitTransform(code, 'test.ts');
      expect(result.code).toBe(code);
      expect(result.map).toBeNull();
    });
  });
});

describe('JIT transform nested class support', () => {
  it('processes classes nested inside function scopes', () => {
    const result = jitTransform(
      `
      import { Component } from '@angular/core';

      @Component({ selector: 'app-top', template: '' })
      export class TopComponent {}

      function factory() {
        @Component({ selector: 'app-inner', template: '' })
        class InnerComponent {}
        return InnerComponent;
      }
    `,
      'test.component.ts',
    ).code;

    // Both top-level and nested classes should be processed
    expect(result).toContain('TopComponent.decorators');
    expect(result).toContain('InnerComponent.decorators');
  });

  // Regression for #2360: a component declared inside a function/callback
  // scope (the common "host component to test a directive" pattern, where the
  // class lives inside a `describe(...)`/`it(...)` block) must have its
  // metadata statements emitted IN SCOPE — emitting them at the end of the
  // file would reference an undefined name and throw `ReferenceError` when the
  // spec module is evaluated.
  it('emits nested-class metadata in scope (no ReferenceError on eval)', () => {
    const emitted = jitTransform(
      `
      import { Component } from '@angular/core';

      export function makeHost() {
        @Component({ selector: 'app-host', template: '' })
        class TestComponent {}
        return TestComponent;
      }
    `,
      'example.component.spec.ts',
    ).code;

    // Stub @angular/core so the emitted JS can run under \`new Function\`.
    const stubs = {
      Component: () => () => undefined,
      ɵcompileComponent: () => undefined,
      ɵcompileDirective: () => undefined,
      ɵcompilePipe: () => undefined,
      ɵcompileNgModule: () => undefined,
    };
    const runnable = emitted
      .replace(
        /import\s+\{([^}]+)\}\s+from\s+['"]@angular\/core['"];?/g,
        (_m, specs: string) => {
          const destructured = specs
            .split(',')
            .map((s) => {
              const parts = s.trim().match(/^(\S+)(?:\s+as\s+(\S+))?$/);
              if (!parts) return '';
              const [, imported, local] = parts;
              return local ? `${imported}: ${local}` : imported;
            })
            .filter(Boolean)
            .join(', ');
          return `const { ${destructured} } = __stubs__;`;
        },
      )
      .replace(/^\s*export\s+(?=function)/gm, '');

    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const fn = new Function('__stubs__', `${runnable}\nreturn makeHost();`);
    const Cls = fn(stubs);

    // Evaluating the factory must not throw, and the in-scope statements must
    // have attached the metadata to the nested class.
    expect(typeof Cls).toBe('function');
    expect((Cls as any).decorators).toBeDefined();
    expect((Cls as any).decorators[0].args[0].selector).toBe('app-host');
  });
});

describe('JIT transform auto-imports decorator classes for signal API downleveling', () => {
  it('adds Input import when input() is downleveled but Input is not imported', () => {
    const result = jitTransform(
      `
      import { Component, input } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        name = input<string>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain(`import { Input } from '@angular/core'`);
    expect(result).toContain('type: Input');
  });

  it('adds Input and Output imports when model() is downleveled', () => {
    const result = jitTransform(
      `
      import { Component, model } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        value = model<string>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain('Input');
    expect(result).toContain('Output');
  });

  it('does not duplicate import when Input is already imported', () => {
    const result = jitTransform(
      `
      import { Component, Input, input } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        name = input<string>();
        @Input() other: string = '';
      }
    `,
      'test.component.ts',
    ).code;

    // Should NOT have a second import line for Input
    const importMatches = result.match(
      /import\s*\{[^}]*Input[^}]*\}\s*from\s*'@angular\/core'/g,
    );
    expect(importMatches!.length).toBe(1);
  });

  it('adds Output import when output() is used without Output import', () => {
    const result = jitTransform(
      `
      import { Component, output } from '@angular/core';

      @Component({ selector: 'app-test', template: '' })
      export class TestComponent {
        clicked = output<void>();
      }
    `,
      'test.component.ts',
    ).code;

    expect(result).toContain(`import { Output } from '@angular/core'`);
  });
});
