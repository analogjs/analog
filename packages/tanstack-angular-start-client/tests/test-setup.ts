import { ByteLengthQueuingStrategy } from 'node:stream/web';
import '@analogjs/vitest-angular/setup-zone';

globalThis.ByteLengthQueuingStrategy ??= ByteLengthQueuingStrategy;

import { TestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';

TestBed.initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
