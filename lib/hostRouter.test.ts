import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHostname, resolvePortalFromRequest } from './hostRouter';
import { buildLlmsFullTxt, buildLlmsTxt, buildPortalJsonLd, getPortalBrandMeta } from './serviceBrand';

test('normalizeHostname strips protocols, paths, ports, and proxy lists', () => {
  assert.equal(normalizeHostname('https://HEALTH.VZ.GAY:443/recovery'), 'health.vz.gay');
  assert.equal(normalizeHostname('fit.vz.gay, 10.0.0.1'), 'fit.vz.gay');
  assert.equal(normalizeHostname('localhost:3000'), 'localhost');
});

test('2-in-1 multi-host router resolves fit.vz.gay and health.vz.gay accurately', () => {
  assert.equal(resolvePortalFromRequest({ hostHeader: 'health.vz.gay' }).service, 'health');
  assert.equal(resolvePortalFromRequest({ hostHeader: 'fit.vz.gay' }).service, 'fit');
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', hostQuery: 'health.vz.gay' }).service,
    'health'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', portalQuery: 'health' }).service,
    'health'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', pathname: '/health' }).service,
    'health'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', pathname: '/feeds' }).service,
    'health'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', pathname: '/recovery' }).service,
    'health'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', pathname: '/bmi' }).service,
    'fit'
  );
  assert.equal(
    resolvePortalFromRequest({ hostHeader: 'localhost:3000', pathname: '/workouts' }).service,
    'fit'
  );
  assert.equal(resolvePortalFromRequest({ hostHeader: 'localhost:3000' }).service, 'fit');
});

test('AI crawler guides and Schema.org JSON-LD reflect active host and include llvm/llms links', () => {
  const healthTxt = buildLlmsTxt('health.vz.gay');
  assert.ok(healthTxt.includes('https://health.vz.gay/llms.txt'));
  assert.ok(healthTxt.includes('https://health.vz.gay/llvm.txt'));
  assert.ok(healthTxt.includes('https://health.vz.gay/llvm-full.txt'));

  const fitFull = buildLlmsFullTxt('fit.vz.gay');
  assert.ok(fitFull.includes('Asia-Pacific / Kemenkes RI'));
  assert.ok(fitFull.includes('GET /llvm.txt'));

  const jsonLd = buildPortalJsonLd(getPortalBrandMeta('health.vz.gay'));
  assert.equal(jsonLd['@context'], 'https://schema.org');
});
