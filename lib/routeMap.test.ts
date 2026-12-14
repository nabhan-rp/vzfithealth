import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findRouteMetaByPath,
  getModuleRoutesForPortal,
  getPortalHomeHref,
  inferPortalFromPathname,
  isNavHrefActive,
} from './routeMap';

test('inferPortalFromPathname resolves dedicated Fit and Health routes accurately', () => {
  assert.equal(inferPortalFromPathname('/bmi'), 'fit');
  assert.equal(inferPortalFromPathname('/workouts'), 'fit');
  assert.equal(inferPortalFromPathname('/connectors'), 'fit');
  assert.equal(inferPortalFromPathname('/community'), 'fit');
  assert.equal(inferPortalFromPathname('/fit'), 'fit');

  assert.equal(inferPortalFromPathname('/mental'), 'health');
  assert.equal(inferPortalFromPathname('/feeds'), 'health');
  assert.equal(inferPortalFromPathname('/recovery'), 'health');
  assert.equal(inferPortalFromPathname('/checkin'), 'health');
  assert.equal(inferPortalFromPathname('/directory'), 'health');
  assert.equal(inferPortalFromPathname('/health'), 'health');

  assert.equal(inferPortalFromPathname('/'), null);
});

test('getPortalHomeHref returns root on matching production host and /health on preview hosts', () => {
  assert.equal(getPortalHomeHref('fit', 'fit.vz.gay'), '/');
  assert.equal(getPortalHomeHref('health', 'health.vz.gay'), '/');
  assert.equal(getPortalHomeHref('fit', 'localhost'), '/');
  assert.equal(getPortalHomeHref('health', 'localhost'), '/health');
});

test('isNavHrefActive matches exact pages and home routes without false positives', () => {
  assert.equal(isNavHrefActive('/', '/', 'fit'), true);
  assert.equal(isNavHrefActive('/fit', '/', 'fit'), true);
  assert.equal(isNavHrefActive('/bmi', '/', 'fit'), false);
  assert.equal(isNavHrefActive('/bmi', '/bmi', 'fit'), true);
  assert.equal(isNavHrefActive('/health', '/health', 'health'), true);
  assert.equal(isNavHrefActive('/mental', '/health', 'health'), false);
  assert.equal(isNavHrefActive('/mental', '/mental', 'health'), true);
  assert.equal(isNavHrefActive('/feeds', '/health', 'health'), false);
  assert.equal(isNavHrefActive('/feeds', '/feeds', 'health'), true);
});

test('module routes expose 4 Fit pages and 5 Health pages (including /mental) and lookup metadata', () => {
  assert.equal(getModuleRoutesForPortal('fit').length, 4);
  assert.equal(getModuleRoutesForPortal('health').length, 5);
  assert.equal(findRouteMetaByPath('/bmi')?.id, 'bmi');
  assert.equal(findRouteMetaByPath('/mental')?.id, 'mental');
  assert.equal(findRouteMetaByPath('/mental')?.portal, 'health');
  assert.equal(findRouteMetaByPath('/directory')?.portal, 'health');
});
