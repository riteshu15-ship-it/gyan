import { describe, it, expect, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { env } from '../src/config/env.js';
import { getFeatureFlags, isFeatureEnabled } from '../src/middleware/featureFlag.js';

// Keep route tests from waiting on a database connection
vi.mock('../src/models/DonationSettings.js', () => ({
  DonationSettings: { findOne: vi.fn().mockResolvedValue(null) },
}));

const original = { donations: env.FEATURE_DONATIONS, teams: env.FEATURE_TEAMS };

afterEach(() => {
  env.FEATURE_DONATIONS = original.donations;
  env.FEATURE_TEAMS = original.teams;
});

describe('Feature flags', () => {
  it('reads the current env values', () => {
    env.FEATURE_DONATIONS = false;
    env.FEATURE_TEAMS = true;
    expect(isFeatureEnabled('donations')).toBe(false);
    expect(getFeatureFlags()).toEqual({ donations: false, teams: true });
  });

  it('GET /api/config/features is public and reports both flags', async () => {
    env.FEATURE_DONATIONS = false;
    env.FEATURE_TEAMS = false;
    const res = await request(app).get('/api/config/features');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ donations: false, teams: false });
  });

  it('hides public donation routes while the flag is off', async () => {
    env.FEATURE_DONATIONS = false;
    for (const path of ['/api/donations/settings', '/api/donations/qr']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('FEATURE_DISABLED');
    }
  });

  it('keeps the admin donation settings route closed to anonymous callers', async () => {
    env.FEATURE_DONATIONS = false;
    const res = await request(app).get('/api/admin/donations/settings');
    expect(res.status).toBe(401);
  });

  it('hides team and invitation routes while the flag is off', async () => {
    env.FEATURE_TEAMS = false;
    const teams = await request(app).get('/api/teams/my');
    expect(teams.status).toBe(404);
    expect(teams.body.error.code).toBe('FEATURE_DISABLED');
    const invitations = await request(app).get('/api/invitations/my');
    expect(invitations.status).toBe(404);
  });

  it('keeps team routes behind login once the flag is on', async () => {
    env.FEATURE_TEAMS = true;
    const res = await request(app).get('/api/teams/my');
    expect(res.status).toBe(401);
  });

  it('allows the configured FRONTEND_URL origin through CORS', async () => {
    const res = await request(app)
      .get('/api/config/features')
      .set('Origin', new URL(env.FRONTEND_URL).origin);
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(new URL(env.FRONTEND_URL).origin);
  });
});
