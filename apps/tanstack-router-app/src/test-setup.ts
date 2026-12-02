import {
  ByteLengthQueuingStrategy,
  CountQueuingStrategy,
  ReadableStream,
  TransformStream,
  WritableStream,
} from 'node:stream/web';
import '@analogjs/vitest-angular/setup-zone';
import '@testing-library/jest-dom/vitest';

Object.assign(globalThis, {
  ByteLengthQueuingStrategy:
    globalThis.ByteLengthQueuingStrategy ?? ByteLengthQueuingStrategy,
  CountQueuingStrategy: globalThis.CountQueuingStrategy ?? CountQueuingStrategy,
  ReadableStream: globalThis.ReadableStream ?? ReadableStream,
  TransformStream: globalThis.TransformStream ?? TransformStream,
  WritableStream: globalThis.WritableStream ?? WritableStream,
});

import { TestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

TestBed.initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
