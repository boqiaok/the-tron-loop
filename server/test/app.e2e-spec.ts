import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In } from 'typeorm';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/app.setup';
import { ActivityCategory } from './../src/modules/activities/enums/activity-category.enum';
import { ActivityCostType } from './../src/modules/activities/enums/activity-cost-type.enum';
import { ActivityDate } from './../src/modules/activities/entities/activity-date.entity';
import { Activity } from './../src/modules/activities/entities/activity.entity';
import { Tag } from './../src/modules/activities/entities/tag.entity';
import { Venue } from './../src/modules/activities/entities/venue.entity';
import { setupSwagger } from './../src/swagger';
import { AdminUser } from './../src/modules/auth/entities/admin-user.entity';
import { AdminSession } from './../src/modules/auth/entities/admin-session.entity';
import { hashPassword } from './../src/modules/auth/password';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ImportItem } from './../src/modules/ingestion/entities/import-item.entity';
import { Source } from './../src/modules/ingestion/entities/source.entity';
import { SourceType } from './../src/modules/ingestion/source-type.enum';
import { S3Client } from '@aws-sdk/client-s3';
import { InMemoryS3Client } from './in-memory-s3-client';

describe('Application (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let adminAgent: ReturnType<typeof request.agent>;
  let adminUserId: string;
  const activityIds: string[] = [];
  const tagIds: string[] = [];
  const venueIds: string[] = [];
  const sourceIds: string[] = [];
  let feedServer: Server;
  let feedUrl: string;
  let changingFeedItems: Record<string, unknown>[] = [];
  const pathFeeds = new Map<string, Record<string, unknown>[]>();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(S3Client)
      .useValue(new InMemoryS3Client())
      .compile();

    app = moduleFixture.createNestApplication();
    setupApp(app, app.get(ConfigService));
    setupSwagger(app);
    await app.init();
    dataSource = app.get(DataSource);

    const password = 'e2e-administrator-password';
    const adminUser = await dataSource.getRepository(AdminUser).save({
      email: `e2e-${Date.now()}@example.com`,
      passwordHash: await hashPassword(password),
      isActive: true,
    });
    adminUserId = adminUser.id;
    adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/admin/login')
      .send({ email: adminUser.email, password })
      .expect(200)
      .expect('set-cookie', /tron_admin_session=/);

    feedServer = createServer((incoming, response) => {
      response.setHeader('Content-Type', 'application/json');
      if (incoming.url === '/changing.json') {
        response.end(JSON.stringify({ items: changingFeedItems }));
        return;
      }
      const pathFeed = pathFeeds.get(incoming.url ?? '');
      if (pathFeed) {
        response.end(JSON.stringify({ items: pathFeed }));
        return;
      }
      response.end(
        JSON.stringify({
          items: [
            {
              externalId: 'feed-activity-1',
              title: 'Imported E2E Workshop',
              description: 'Imported from the E2E JSON feed',
              startsAt: '2026-08-15T14:00:00+12:00',
              endsAt: '2026-08-15T16:00:00+12:00',
              venue: {
                name: 'Imported E2E Venue',
                address: '2 Victoria Street',
                suburb: 'Hamilton Central',
              },
              tags: ['Imported'],
              costType: 'free',
            },
            {
              externalId: 'feed-activity-duplicate',
              title: 'Imported E2E Workshop',
              description: 'A duplicate from another source record',
              startsAt: '2026-08-15T14:00:00+12:00',
              endsAt: '2026-08-15T16:00:00+12:00',
              venue: {
                name: 'Imported E2E Venue',
                address: '2 Victoria Street',
                suburb: 'Hamilton Central',
              },
            },
          ],
        }),
      );
    });
    await new Promise<void>((resolve) => {
      feedServer.listen(0, '127.0.0.1', resolve);
    });
    const feedAddress = feedServer.address() as AddressInfo;
    feedUrl = `http://127.0.0.1:${feedAddress.port}/events.json`;
  });

  it('rejects unauthenticated administration requests', () => {
    return request(app.getHttpServer())
      .get('/api/v1/admin/activities')
      .expect(401);
  });

  it('returns the authenticated administrator session', async () => {
    const response = await adminAgent
      .get('/api/v1/auth/admin/session')
      .expect(200);
    const session = response.body as { id: string; email: string };
    expect(session.id).toBe(adminUserId);
    expect(session.email).toContain('@example.com');
  });

  it('uploads and removes an administrator image', async () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
    ]);
    const uploadResponse = await adminAgent
      .post('/api/v1/admin/media/images')
      .attach('file', png, {
        filename: 'activity.png',
        contentType: 'image/png',
      })
      .expect(201);
    const uploaded = uploadResponse.body as { filename: string; url: string };
    expect(uploaded.url).toMatch(
      new RegExp(`/images/${uploaded.filename.replace('.', '\\.')}$`),
    );

    await adminAgent
      .delete(`/api/v1/admin/media/images/${uploaded.filename}`)
      .expect(204);
  });

  it('rejects a file that only claims to be an image', () => {
    return adminAgent
      .post('/api/v1/admin/media/images')
      .attach('file', Buffer.from('not an image'), {
        filename: 'fake.png',
        contentType: 'image/png',
      })
      .expect(400);
  });

  it('imports JSON feed activities as drafts and records duplicates', async () => {
    const sourceResponse = await adminAgent
      .post('/api/v1/admin/sources')
      .send({
        name: `E2E feed ${Date.now()}`,
        sourceType: SourceType.JsonFeed,
        feedUrl,
        scheduleHours: 24,
      })
      .expect(201);
    const source = sourceResponse.body as { id: string };
    sourceIds.push(source.id);

    const firstRunResponse = await adminAgent
      .post(`/api/v1/admin/sources/${source.id}/import`)
      .expect(201);
    expect(firstRunResponse.body).toEqual(
      expect.objectContaining({
        status: 'succeeded',
        createdCount: 1,
        duplicateCount: 1,
        failedCount: 0,
      }),
    );

    const imported = await dataSource.getRepository(Activity).findOneByOrFail({
      sourceId: source.id,
      externalId: 'feed-activity-1',
    });
    activityIds.push(imported.id);
    expect(imported.status).toBe('draft');

    const secondRunResponse = await adminAgent
      .post(`/api/v1/admin/sources/${source.id}/import`)
      .expect(201);
    expect(secondRunResponse.body).toEqual(
      expect.objectContaining({
        status: 'succeeded',
        updatedCount: 1,
        duplicateCount: 1,
      }),
    );

    const deleteResponse = await adminAgent
      .delete(`/api/v1/admin/activities/${imported.id}`)
      .expect(409);
    expect((deleteResponse.body as { message: string }).message).toContain(
      'Reject it instead',
    );

    await adminAgent
      .post('/api/v1/admin/activities/reject')
      .send({ ids: [imported.id], reason: 'not_suitable' })
      .expect(200)
      .expect({ rejected: [imported.id], skipped: [] });
    const thirdRunResponse = await adminAgent
      .post(`/api/v1/admin/sources/${source.id}/import`)
      .expect(201);
    const thirdRun = thirdRunResponse.body as {
      id: string;
      createdCount: number;
      updatedCount: number;
    };
    expect(thirdRun).toMatchObject({ createdCount: 0, updatedCount: 0 });
    const ignored = await dataSource.getRepository(ImportItem).findOneByOrFail({
      runId: thirdRun.id,
      externalId: 'feed-activity-1',
    });
    expect(ignored).toMatchObject({
      outcome: 'ignored',
      activityId: imported.id,
    });
    await expect(
      dataSource.getRepository(Activity).findOneByOrFail({ id: imported.id }),
    ).resolves.toMatchObject({ status: 'rejected' });

    await adminAgent
      .post(`/api/v1/admin/activities/${imported.id}/restore`)
      .expect(200);
    await expect(
      dataSource.getRepository(Activity).findOneByOrFail({ id: imported.id }),
    ).resolves.toMatchObject({
      status: 'draft',
      rejectedAt: null,
      rejectionReason: null,
    });
  });

  it('keeps rejected activities out of the default list and public site', async () => {
    const token = `Rejected${Date.now()}`;
    const response = await adminAgent
      .post('/api/v1/admin/activities')
      .send({
        title: token,
        description: 'Rejected activity',
        dates: [{ startsAt: '2099-06-01T07:00:00Z' }],
      })
      .expect(201);
    const { id, slug } = response.body as { id: string; slug: string };
    activityIds.push(id);

    const rejectResponse = await adminAgent
      .post('/api/v1/admin/activities/reject')
      .send({
        ids: [id, '00000000-0000-4000-8000-000000000000'],
        reason: 'duplicate',
      })
      .expect(200);
    expect(rejectResponse.body).toMatchObject({ rejected: [id] });
    await adminAgent
      .post('/api/v1/admin/activities/reject')
      .send({ ids: [id], reason: 'maybe' })
      .expect(400);
    await adminAgent
      .patch(`/api/v1/admin/activities/${id}`)
      .send({ title: `${token} edited` })
      .expect(409);
    await adminAgent.post(`/api/v1/admin/activities/${id}/publish`).expect(409);

    type AdminPage = {
      items: Array<{
        id: string;
        rejectedAt: string | null;
        rejectionReason: string | null;
      }>;
      total: number;
      statusCounts: { rejected: number };
    };
    const list = async (query: Record<string, string>) =>
      (
        await adminAgent
          .get('/api/v1/admin/activities')
          .query({ q: token, ...query })
          .expect(200)
      ).body as AdminPage;
    const all = await list({});
    expect(all).toMatchObject({ items: [], total: 0 });
    expect(all.statusCounts.rejected).toBe(1);
    const rejected = await list({ status: 'rejected' });
    expect(rejected.total).toBe(1);
    expect(rejected.items[0]).toMatchObject({
      id,
      rejectionReason: 'duplicate',
    });
    expect(rejected.items[0].rejectedAt).not.toBeNull();

    await request(app.getHttpServer())
      .get(`/api/v1/activities/${slug}`)
      .expect(404);

    await adminAgent.post(`/api/v1/admin/activities/${id}/restore`).expect(200);
    await adminAgent.post(`/api/v1/admin/activities/${id}/restore`).expect(409);
    await adminAgent.delete(`/api/v1/admin/activities/${id}`).expect(204);
  });

  it('publishes supported regular activities and rejects unsupported recurrence', async () => {
    await adminAgent
      .post('/api/v1/admin/activities')
      .send({
        title: `Invalid recurrence ${Date.now()}`,
        description: 'Invalid monthly recurrence',
        dates: [
          {
            startsAt: '2026-09-07T18:00:00+12:00',
            recurrenceRule: 'FREQ=MONTHLY',
          },
        ],
      })
      .expect(400);

    const createResponse = await adminAgent
      .post('/api/v1/admin/activities')
      .send({
        title: `Regular E2E Activity ${Date.now()}`,
        description: 'A supported recurring activity',
        dates: [
          {
            startsAt: '2026-09-07T18:00:00+12:00',
            endsAt: '2026-09-07T19:00:00+12:00',
            recurrenceRule:
              'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;UNTIL=20261231;EXDATE=20261026',
          },
        ],
      })
      .expect(201);
    const activity = createResponse.body as { id: string };
    activityIds.push(activity.id);
    await adminAgent
      .post(`/api/v1/admin/activities/${activity.id}/publish`)
      .expect(200);

    const regularResponse = await request(app.getHttpServer())
      .get('/api/v1/activities/regular')
      .expect(200);
    const regular = regularResponse.body as Array<{
      id: string;
      dates: Array<{ recurrenceRule: string | null }>;
    }>;
    const recurringActivity = regular.find(({ id }) => id === activity.id);
    expect(recurringActivity).toBeDefined();
    expect(recurringActivity?.dates[0]?.recurrenceRule).toContain('INTERVAL=2');

    const weekResponse = await request(app.getHttpServer())
      .get('/api/v1/activities')
      .query({
        from: '2026-09-07T00:00:00+12:00',
        to: '2026-09-14T00:00:00+12:00',
        limit: 100,
      })
      .expect(200);
    const week = weekResponse.body as { items: Array<{ id: string }> };
    expect(week.items.map(({ id }) => id)).not.toContain(activity.id);
  });

  it('filters, sorts and bulk publishes administration activities', async () => {
    const token = `AdminList${Date.now()}`;
    const source = await dataSource.getRepository(Source).save({
      name: `E2E admin list ${token}`,
      feedUrl: 'https://example.com/admin-list.json',
      sourceType: SourceType.JsonFeed,
    });
    sourceIds.push(source.id);
    const createActivity = async (label: string, ...startsAts: string[]) => {
      const response = await adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `${token} ${label}`,
          description: 'Administration list activity',
          dates: startsAts.map((startsAt) => ({ startsAt })),
        })
        .expect(201);
      const { id } = response.body as { id: string };
      activityIds.push(id);
      return id;
    };
    const upcoming = await createActivity('upcoming', '2099-03-01T10:00:00Z');
    const past = await createActivity('past', '2020-03-01T10:00:00Z');
    const published = await createActivity('published', '2098-03-01T10:00:00Z');
    // Its earliest date has passed, so it sorts by its next date instead.
    const series = await createActivity(
      'series',
      '2020-02-01T10:00:00Z',
      '2021-02-01T10:00:00Z',
      '2098-06-01T10:00:00Z',
      '2099-06-01T10:00:00Z',
    );
    await adminAgent
      .post(`/api/v1/admin/activities/${published}/publish`)
      .expect(200);
    await dataSource
      .getRepository(Activity)
      .update(upcoming, { sourceId: source.id });

    type AdminPage = {
      items: Array<{ id: string; source: { name: string } | null }>;
      total: number;
      statusCounts: { draft: number; published: number; cancelled: number };
    };
    const list = async (query: Record<string, string>) => {
      const response = await adminAgent
        .get('/api/v1/admin/activities')
        .query({ q: token, ...query })
        .expect(200);
      return response.body as AdminPage;
    };
    const ids = (page: AdminPage) => page.items.map(({ id }) => id);

    expect(ids(await list({}))).toEqual([past, published, series, upcoming]);
    expect(ids(await list({ sortBy: 'startsAt', order: 'desc' }))).toEqual([
      upcoming,
      series,
      published,
      past,
    ]);
    expect(ids(await list({ schedule: 'series' }))).toEqual([series]);
    expect(ids(await list({ schedule: 'single' }))).toEqual([
      past,
      published,
      upcoming,
    ]);
    expect(ids(await list({ timing: 'upcoming' })).sort()).toEqual(
      [upcoming, published, series].sort(),
    );
    expect(ids(await list({ timing: 'past' }))).toEqual([past]);
    expect(ids(await list({ source: 'manual' })).sort()).toEqual(
      [past, published, series].sort(),
    );
    const fromSource = await list({ source: source.id });
    expect(ids(fromSource)).toEqual([upcoming]);
    expect(fromSource.items[0].source?.name).toBe(source.name);
    await adminAgent
      .get('/api/v1/admin/activities')
      .query({ source: 'not-a-source' })
      .expect(400);

    const publishResponse = await adminAgent
      .post('/api/v1/admin/activities/publish')
      .send({ ids: [upcoming, past, published] })
      .expect(200);
    expect(publishResponse.body).toEqual({
      published: [upcoming, past],
      skipped: [
        {
          id: published,
          reason: 'Only draft activities can be published',
        },
      ],
    });

    const afterPublish = await list({ status: 'published' });
    expect(afterPublish.total).toBe(3);
    expect(afterPublish.statusCounts).toEqual({
      draft: 1,
      published: 3,
      cancelled: 0,
      rejected: 0,
    });
  });

  it('groups draft activities for review', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/activity-review')
      .expect(401);

    const token = `Review${Date.now()}`;
    const createDraft = async (title: string, startsAt: string) => {
      const response = await adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `${token} ${title}`,
          description: 'Review activity',
          costType: 'free',
          dates: [{ startsAt }],
        })
        .expect(201);
      const { id } = response.body as { id: string };
      activityIds.push(id);
      return id;
    };
    const recital = await createDraft('Recital', '2099-05-01T07:00:00Z');
    const service = await createDraft(
      'Justice of the Peace',
      '2099-05-02T07:00:00Z',
    );
    const ended = await createDraft('Open Day', '2020-05-01T07:00:00Z');
    const rejected = await createDraft('Energy Circle', '2099-05-03T07:00:00Z');
    await adminAgent
      .post('/api/v1/admin/activities/reject')
      .send({ ids: [rejected], reason: 'not_suitable' })
      .expect(200);
    // A different slug, but the same title once normalised.
    const repeat = await createDraft('Energy Circles', '2099-06-03T07:00:00Z');

    const response = await adminAgent
      .get('/api/v1/admin/activity-review')
      .expect(200);
    const body = response.body as {
      counts: { recommended: number; review: number; skip: number };
      endedCount: number;
      items: Array<{
        activity: { id: string };
        group: string;
        reasons: string[];
        suggestedRejection: string | null;
      }>;
    };
    const byId = new Map(body.items.map((item) => [item.activity.id, item]));
    expect(byId.get(recital)).toMatchObject({
      group: 'recommended',
      reasons: ['trusted_source', 'one_off'],
    });
    expect(byId.get(service)).toMatchObject({ group: 'skip' });
    expect(byId.get(service)?.reasons[0]).toBe('service');
    expect(byId.has(ended)).toBe(false);
    expect(body.endedCount).toBeGreaterThanOrEqual(1);
    expect(byId.has(rejected)).toBe(false);
    expect(byId.get(repeat)).toMatchObject({
      group: 'skip',
      suggestedRejection: 'not_suitable',
    });
    expect(byId.get(repeat)?.reasons[0]).toBe('previously_rejected');
    expect(
      body.counts.recommended + body.counts.review + body.counts.skip,
    ).toBe(body.items.length);
  });

  it('adds new dates to published activities and reports other source changes', async () => {
    const token = `SourceChange${Date.now()}`;
    const day = (days: number) =>
      new Date(Date.now() + days * 24 * 60 * 60 * 1000)
        .toISOString()
        .replace(/\.\d{3}Z$/, 'Z');
    const listing = (overrides: Record<string, unknown>) => ({
      externalId: token,
      title: `${token} Market`,
      description: 'A market that changes at its source',
      startsAt: day(3),
      venue: { name: `${token} Hall`, address: '1 Grey Street' },
      costType: 'free',
      ...overrides,
    });
    const sourceResponse = await adminAgent
      .post('/api/v1/admin/sources')
      .send({
        name: `E2E changing feed ${token}`,
        sourceType: SourceType.JsonFeed,
        feedUrl: feedUrl.replace('/events.json', '/changing.json'),
      })
      .expect(201);
    const source = sourceResponse.body as { id: string };
    sourceIds.push(source.id);
    const importRun = async () =>
      (
        await adminAgent
          .post(`/api/v1/admin/sources/${source.id}/import`)
          .expect(201)
      ).body as { id: string };
    const outcome = async (runId: string) =>
      dataSource
        .getRepository(ImportItem)
        .findOneByOrFail({ runId, externalId: token });
    type Changed = Array<{
      activity: { id: string; dates: Array<{ startsAt: string }> };
      changes: Array<{
        kind: string;
        before: string | null;
        after: string | null;
        dates: string[];
      }>;
    }>;
    const pendingFor = async (id: string) =>
      (
        (await adminAgent.get('/api/v1/admin/source-changes').expect(200))
          .body as Changed
      ).find(({ activity }) => activity.id === id);

    changingFeedItems = [listing({ startsAt: day(3) })];
    await importRun();
    const activity = await dataSource
      .getRepository(Activity)
      .findOneByOrFail({ sourceId: source.id, externalId: token });
    activityIds.push(activity.id);
    await adminAgent
      .post(`/api/v1/admin/activities/${activity.id}/publish`)
      .expect(200);

    let run = await importRun();
    expect(await outcome(run.id)).toMatchObject({ outcome: 'unchanged' });
    expect(await pendingFor(activity.id)).toBeUndefined();

    // The JSON feed lists one date per item, so a new date replaces the old:
    // the new date is added and the old one removed.
    changingFeedItems = [listing({ startsAt: day(10) })];
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({
      outcome: 'updated',
      message: 'Added 1 new date, removed 1 date',
    });
    const startTimes = async () =>
      (
        await dataSource
          .getRepository(ActivityDate)
          .findBy({ activityId: activity.id })
      ).map(({ startsAt }) => startsAt.toISOString());
    expect(await startTimes()).toEqual([new Date(day(10)).toISOString()]);
    expect(await pendingFor(activity.id)).toBeUndefined();

    // A cost and title the editor has not changed follow the source.
    changingFeedItems = [
      listing({
        startsAt: day(10),
        title: `${token} Night Market`,
        costType: 'paid',
        costAmountFrom: 5,
        costDetails: 'Entry NZ$5',
      }),
    ];
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({
      outcome: 'updated',
      message: 'Updated the cost, updated the title',
    });
    expect(
      await dataSource.getRepository(Activity).findOneByOrFail({
        id: activity.id,
      }),
    ).toMatchObject({
      title: `${token} Night Market`,
      costType: 'paid',
      costAmountFrom: '5.00',
      costDetails: 'Entry NZ$5',
    });

    // An edited cost is the editor's, so a later source change is reported.
    await dataSource.getRepository(Activity).update(activity.id, {
      costType: ActivityCostType.Free,
      costAmountFrom: null,
    });
    changingFeedItems = [
      listing({
        startsAt: day(10),
        title: `${token} Night Market`,
        costType: 'paid',
        costAmountFrom: 8,
        venue: { name: 'Another Venue', address: '9 Other Road' },
      }),
    ];
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({
      outcome: 'review_required',
    });
    expect((await pendingFor(activity.id))?.changes).toEqual([
      {
        kind: 'venue',
        before: `${token} Hall`,
        after: 'Another Venue',
        dates: [],
      },
      { kind: 'cost', before: 'From $5.00', after: 'From $8.00', dates: [] },
    ]);
    expect(
      (
        await dataSource.getRepository(Activity).findOneByOrFail({
          id: activity.id,
        })
      ).costType,
    ).toBe('free');

    await adminAgent
      .post(`/api/v1/admin/source-changes/${activity.id}/accept`)
      .expect(204);
    await adminAgent
      .post(`/api/v1/admin/source-changes/${activity.id}/accept`)
      .expect(409);
    expect(await pendingFor(activity.id)).toBeUndefined();
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({ outcome: 'unchanged' });
    expect(await pendingFor(activity.id)).toBeUndefined();

    // With no upcoming date left, an editor confirms the dates are gone.
    changingFeedItems = [
      listing({
        startsAt: day(-1),
        title: `${token} Night Market`,
        costType: 'paid',
        costAmountFrom: 8,
        venue: { name: 'Another Venue', address: '9 Other Road' },
      }),
    ];
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({
      outcome: 'review_required',
    });
    expect((await pendingFor(activity.id))?.changes).toEqual([
      {
        kind: 'dates_removed',
        before: null,
        after: null,
        dates: [new Date(day(10)).toISOString()],
      },
    ]);
    expect(await startTimes()).toEqual([new Date(day(10)).toISOString()]);

    // Confirming removes the dates; the activity stays published, paused.
    await adminAgent
      .post(`/api/v1/admin/source-changes/${activity.id}/accept`)
      .expect(204);
    expect(await startTimes()).toEqual([]);
    expect(
      (
        await dataSource.getRepository(Activity).findOneByOrFail({
          id: activity.id,
        })
      ).status,
    ).toBe('published');

    // When the source lists dates again, they return without an editor.
    changingFeedItems = [
      listing({
        startsAt: day(12),
        title: `${token} Night Market`,
        costType: 'paid',
        costAmountFrom: 8,
        venue: { name: 'Another Venue', address: '9 Other Road' },
      }),
    ];
    run = await importRun();
    expect(await outcome(run.id)).toMatchObject({
      outcome: 'updated',
      message: 'Added 1 new date',
    });
    expect(await startTimes()).toEqual([new Date(day(12)).toISOString()]);
    expect(await pendingFor(activity.id)).toBeUndefined();
    await dataSource.getRepository(Venue).delete({ name: `${token} Hall` });
  });

  it('matches an all-day listing to a timed one on the same day across sources', async () => {
    const token = `AllDay${Date.now()}`;
    const listing = (
      externalId: string,
      startsAt: string,
      isAllDay = false,
    ) => ({
      externalId,
      title: `${token} Scarecrow Festival`,
      description: 'A festival listed by two sources',
      startsAt,
      isAllDay,
      venue: { name: `${token} Gardens`, address: 'Hungerford Crescent' },
    });
    pathFeeds.set(`/${token}-timed.json`, [
      listing('first-day', '2099-07-10T11:00:00+12:00'),
    ]);
    pathFeeds.set(`/${token}-all-day.json`, [
      listing('first-day', '2099-07-10T00:00:00+12:00', true),
      listing('second-day', '2099-07-11T00:00:00+12:00', true),
    ]);
    pathFeeds.set(`/${token}-timed-later.json`, [
      listing('second-day', '2099-07-11T11:00:00+12:00'),
    ]);
    const importFeed = async (path: string) => {
      const sourceResponse = await adminAgent
        .post('/api/v1/admin/sources')
        .send({
          name: `E2E ${path}`,
          sourceType: SourceType.JsonFeed,
          feedUrl: feedUrl.replace('/events.json', path),
        })
        .expect(201);
      const source = sourceResponse.body as { id: string };
      sourceIds.push(source.id);
      const run = await adminAgent
        .post(`/api/v1/admin/sources/${source.id}/import`)
        .expect(201);
      const activities = await dataSource
        .getRepository(Activity)
        .findBy({ sourceId: source.id });
      activityIds.push(...activities.map(({ id }) => id));
      return {
        run: run.body as { createdCount: number; duplicateCount: number },
        items: await dataSource
          .getRepository(ImportItem)
          .findBy({ sourceId: source.id }),
        activities,
      };
    };

    const timed = await importFeed(`/${token}-timed.json`);
    const allDay = await importFeed(`/${token}-all-day.json`);
    expect(allDay.run).toMatchObject({ createdCount: 1, duplicateCount: 1 });
    expect(
      allDay.items.find(({ externalId }) => externalId === 'first-day'),
    ).toMatchObject({
      outcome: 'duplicate',
      activityId: timed.activities[0].id,
    });

    const later = await importFeed(`/${token}-timed-later.json`);
    expect(later.run).toMatchObject({ createdCount: 0, duplicateCount: 1 });
    expect(later.items[0].activityId).toBe(
      allDay.activities.find(({ externalId }) => externalId === 'second-day')
        ?.id,
    );
    await dataSource.getRepository(Venue).delete({ name: `${token} Gardens` });
  });

  it('fills the missing cost of a draft from a matching listing and keeps it', async () => {
    const token = `CostFill${Date.now()}`;
    const listing = (
      externalId: string,
      title: string,
      startsAt: string,
      cost: Record<string, unknown> = {},
    ) => ({
      externalId,
      title: `${token} ${title}`,
      description: 'An event listed by two sources',
      startsAt,
      isAllDay: !cost.costType,
      venue: { name: `${token} Arena`, address: 'Brooklyn Road' },
      ...cost,
    });
    const priced = {
      costType: 'paid',
      costAmountFrom: 15,
      costDetails: 'Tickets from NZ$15.00',
    };
    pathFeeds.set(`/${token}-no-price.json`, [
      listing('draft', 'Obstacle Run', '2099-08-10T00:00:00+12:00'),
      listing('published', 'Lantern Walk', '2099-08-11T00:00:00+12:00'),
    ]);
    pathFeeds.set(`/${token}-priced.json`, [
      listing('draft', 'Obstacle Run', '2099-08-10T09:00:00+12:00', priced),
      listing('published', 'Lantern Walk', '2099-08-11T19:00:00+12:00', priced),
    ]);
    const createSource = async (path: string) => {
      const response = await adminAgent
        .post('/api/v1/admin/sources')
        .send({
          name: `E2E ${path}`,
          sourceType: SourceType.JsonFeed,
          feedUrl: feedUrl.replace('/events.json', path),
        })
        .expect(201);
      const { id } = response.body as { id: string };
      sourceIds.push(id);
      return id;
    };
    const runImport = (sourceId: string) =>
      adminAgent.post(`/api/v1/admin/sources/${sourceId}/import`).expect(201);
    const cost = async (id: string) => {
      const { costType, costAmountFrom, costDetails } = await dataSource
        .getRepository(Activity)
        .findOneByOrFail({ id });
      return { costType, costAmountFrom, costDetails };
    };

    const noPrice = await createSource(`/${token}-no-price.json`);
    await runImport(noPrice);
    const activities = await dataSource
      .getRepository(Activity)
      .findBy({ sourceId: noPrice });
    activityIds.push(...activities.map(({ id }) => id));
    const byExternalId = (externalId: string) =>
      activities.find((activity) => activity.externalId === externalId)!.id;
    const draft = byExternalId('draft');
    const published = byExternalId('published');
    await adminAgent
      .post(`/api/v1/admin/activities/${published}/publish`)
      .expect(200);

    const pricedSource = await createSource(`/${token}-priced.json`);
    await runImport(pricedSource);
    const pricedItems = await dataSource
      .getRepository(ImportItem)
      .findBy({ sourceId: pricedSource });
    expect(pricedItems.map(({ outcome }) => outcome)).toEqual([
      'duplicate',
      'duplicate',
    ]);
    expect(
      pricedItems.find(({ activityId }) => activityId === draft)?.message,
    ).toMatch(/and filled its missing cost$/);
    expect(await cost(draft)).toEqual({
      costType: 'paid',
      costAmountFrom: '15.00',
      costDetails: 'Tickets from NZ$15.00',
    });
    // Published activities change only through an editor.
    expect((await cost(published)).costType).toBe('unknown');

    await runImport(noPrice);
    expect((await cost(draft)).costAmountFrom).toBe('15.00');
    await dataSource.getRepository(Venue).delete({ name: `${token} Arena` });
  });

  it('flags a published activity its source stops listing', async () => {
    const token = `Unlisted${Date.now()}`;
    const startsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z');
    const listing = (externalId: string) => ({
      externalId,
      title: `${token} ${externalId}`,
      description: 'A listing that may disappear',
      startsAt,
      venue: { name: `${token} Hall`, address: '3 Grey Street' },
      costType: 'free',
    });
    const path = `/${token}.json`;
    pathFeeds.set(path, [listing('kept'), listing('dropped')]);
    const sourceResponse = await adminAgent
      .post('/api/v1/admin/sources')
      .send({
        name: `E2E ${path}`,
        sourceType: SourceType.JsonFeed,
        feedUrl: feedUrl.replace('/events.json', path),
      })
      .expect(201);
    const source = sourceResponse.body as { id: string };
    sourceIds.push(source.id);
    const runImport = () =>
      adminAgent.post(`/api/v1/admin/sources/${source.id}/import`).expect(201);
    const pendingFor = async (id: string) =>
      (
        (await adminAgent.get('/api/v1/admin/source-changes').expect(200))
          .body as Array<{
          activity: { id: string };
          changes: Array<{ kind: string; dates: string[] }>;
        }>
      ).find(({ activity }) => activity.id === id);

    await runImport();
    const dropped = await dataSource
      .getRepository(Activity)
      .findOneByOrFail({ sourceId: source.id, externalId: 'dropped' });
    const kept = await dataSource
      .getRepository(Activity)
      .findOneByOrFail({ sourceId: source.id, externalId: 'kept' });
    activityIds.push(dropped.id, kept.id);
    await adminAgent
      .post(`/api/v1/admin/activities/${dropped.id}/publish`)
      .expect(200);

    pathFeeds.set(path, [listing('kept')]);
    await runImport();
    expect((await pendingFor(dropped.id))?.changes).toEqual([
      expect.objectContaining({
        kind: 'unlisted',
        dates: [new Date(startsAt).toISOString()],
      }),
    ]);

    const droppedDates = async () =>
      (
        await dataSource
          .getRepository(ActivityDate)
          .findBy({ activityId: dropped.id })
      ).map(({ startsAt }) => startsAt.toISOString());
    await adminAgent
      .post(`/api/v1/admin/source-changes/${dropped.id}/accept`)
      .expect(204);
    expect(await droppedDates()).toEqual([]);
    await runImport();
    expect(await pendingFor(dropped.id)).toBeUndefined();

    pathFeeds.set(path, [listing('kept'), listing('dropped')]);
    await runImport();
    expect(await pendingFor(dropped.id)).toBeUndefined();
    expect(await droppedDates()).toEqual([new Date(startsAt).toISOString()]);
    await dataSource.getRepository(Venue).delete({ name: `${token} Hall` });
  });

  it('GET /api/v1/health reports a healthy database', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({
        status: 'ok',
        info: {
          database: { status: 'up' },
        },
        error: {},
        details: {
          database: { status: 'up' },
        },
      });
  });

  it('GET /api/docs-json exposes the OpenAPI document', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200)
      .expect('Content-Type', /json/);
    const document = response.body as {
      info?: { title?: string };
      paths?: Record<string, unknown>;
      components?: {
        schemas?: Record<
          string,
          { properties?: Record<string, { type?: string; nullable?: boolean }> }
        >;
      };
    };

    expect(document.info?.title).toBe('whatson API');
    expect(document.paths).toHaveProperty('/api/v1/admin/activities');
    expect(document.paths).toHaveProperty('/api/v1/activities/{slug}');
    expect(
      document.components?.schemas?.CreateActivityDto.properties?.summary,
    ).toEqual(expect.objectContaining({ type: 'string', nullable: true }));
  });

  it('GET / does not expose the removed starter endpoint', () => {
    return request(app.getHttpServer()).get('/').expect(404);
  });

  describe('activity lifecycle', () => {
    const uniquePart = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const activityTitle = `E2E Activity ${uniquePart}`;
    const publicRange = {
      from: '2026-08-14T00:00:00+12:00',
      to: '2026-08-17T00:00:00+12:00',
    };
    let activityId: string;
    let laterActivityId: string;
    let venueId: string;
    let tagId: string;

    it('creates supporting venue and tag records', async () => {
      const venueResponse = await adminAgent
        .post('/api/v1/admin/venues')
        .send({
          name: `E2E Venue ${uniquePart}`,
          address: '1 Victoria Street',
          suburb: 'Hamilton East',
          latitude: -37.7909,
          longitude: 175.2845,
        })
        .expect(201);
      const venue = venueResponse.body as { id: string; city: string };
      venueId = venue.id;
      venueIds.push(venueId);
      expect(venue.city).toBe('Hamilton');

      const tagResponse = await adminAgent
        .post('/api/v1/admin/tags')
        .send({ name: `E2E Family ${uniquePart}` })
        .expect(201);
      const tag = tagResponse.body as { id: string; slug: string };
      tagId = tag.id;
      tagIds.push(tagId);
      expect(tag.slug).toContain('e2e-family');
    });

    it('rejects an activity whose end time is before its start time', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Invalid ${uniquePart}`,
          description: 'Invalid date range',
          dates: [
            {
              startsAt: '2026-08-14T21:00:00+12:00',
              endsAt: '2026-08-14T18:00:00+12:00',
            },
          ],
        })
        .expect(400);
    });

    it('rejects an activity whose end time equals its start time', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Zero duration ${uniquePart}`,
          description: 'Invalid zero-duration activity',
          dates: [
            {
              startsAt: '2026-08-14T18:00:00+12:00',
              endsAt: '2026-08-14T18:00:00+12:00',
            },
          ],
        })
        .expect(400);
    });

    it('rejects an activity with a whitespace-only title', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: '   ',
          description: 'Invalid title',
          dates: [{ startsAt: '2026-08-14T18:00:00+12:00' }],
        })
        .expect(400);
    });

    it('rejects an activity that references a missing venue', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Missing Venue ${uniquePart}`,
          description: 'Invalid venue reference',
          venueId: '00000000-0000-4000-8000-000000000001',
          dates: [{ startsAt: '2026-08-14T18:00:00+12:00' }],
        })
        .expect(400);
    });

    it('rejects the removed koha cost type', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Koha ${uniquePart}`,
          description: 'Removed cost type',
          costType: 'koha',
          dates: [{ startsAt: '2026-08-14T18:00:00+12:00' }],
        })
        .expect(400);
    });

    it('creates a draft activity with dates, venue and tags', async () => {
      const response = await adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: activityTitle,
          summary: 'Initial summary',
          description: 'Created by the activity lifecycle E2E test',
          imageUrl: '/images/activities/event-triptych.png',
          environment: 'indoor',
          costType: 'free',
          venueId,
          tagIds: [tagId],
          dates: [
            {
              startsAt: '2026-08-14T18:00:00+12:00',
              endsAt: '2026-08-14T21:00:00+12:00',
            },
            {
              startsAt: '2026-08-16T10:00:00+12:00',
              endsAt: '2026-08-16T12:00:00+12:00',
            },
          ],
        })
        .expect(201);
      const activity = response.body as {
        id: string;
        slug: string;
        status: string;
        imageUrl: string;
        environment: string;
        venue: { id: string };
        tags: Array<{ id: string }>;
        dates: Array<{ timezone: string }>;
      };

      activityId = activity.id;
      activityIds.push(activityId);
      expect(activity.status).toBe('draft');
      expect(activity.imageUrl).toBe('/images/activities/event-triptych.png');
      expect(activity.environment).toBe('indoor');
      expect(activity.venue.id).toBe(venueId);
      expect(activity.tags).toEqual([expect.objectContaining({ id: tagId })]);
      expect(activity.dates[0].timezone).toBe('Pacific/Auckland');
    });

    it('does not expose a draft through the public API', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, q: activityTitle })
        .expect(200);
      const page = response.body as { items: Array<{ id: string }> };

      expect(page.items).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: activityId })]),
      );
    });

    it('rejects a duplicate activity slug', () => {
      return adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: activityTitle,
          description: 'Duplicate slug',
          dates: [{ startsAt: '2026-08-15T18:00:00+12:00' }],
        })
        .expect(409);
    });

    it('partially updates the draft and replaces its tags', async () => {
      const response = await adminAgent
        .patch(`/api/v1/admin/activities/${activityId}`)
        .send({ summary: 'Updated summary', tagIds: [] })
        .expect(200);
      const activity = response.body as {
        summary: string;
        slug: string;
        tags: unknown[];
      };

      expect(activity.summary).toBe('Updated summary');
      expect(activity.slug).toContain('e2e-activity');
      expect(activity.tags).toEqual([]);
    });

    it('publishes activities used by the public query tests', async () => {
      await adminAgent
        .patch(`/api/v1/admin/activities/${activityId}`)
        .send({ tagIds: [tagId] })
        .expect(200);

      const publishResponse = await adminAgent
        .post(`/api/v1/admin/activities/${activityId}/publish`)
        .expect(200);
      const published = publishResponse.body as {
        status: string;
        publishedAt: string | null;
      };
      expect(published.status).toBe('published');
      expect(published.publishedAt).not.toBeNull();

      const laterResponse = await adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Later E2E Activity ${uniquePart}`,
          description: 'Used to verify public ordering',
          costType: 'paid',
          dates: [{ startsAt: '2026-08-15T10:00:00+12:00' }],
        })
        .expect(201);
      laterActivityId = (laterResponse.body as { id: string }).id;
      activityIds.push(laterActivityId);
      await adminAgent
        .post(`/api/v1/admin/activities/${laterActivityId}/publish`)
        .expect(200);
    });

    it('filters, de-duplicates and orders public activities by matching dates', async () => {
      const listResponse = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          from: '2026-08-14T00:00:00+12:00',
          to: '2026-08-17T00:00:00+12:00',
          page: 1,
          limit: 100,
        })
        .expect(200);
      const page = listResponse.body as {
        items: Array<{ id: string; dates: unknown[] }>;
        totalPages: number;
      };
      const testActivityIds = page.items
        .filter((activity) =>
          [activityId, laterActivityId].includes(activity.id),
        )
        .map((activity) => activity.id);

      expect(testActivityIds).toEqual([activityId, laterActivityId]);
      expect(testActivityIds.filter((id) => id === activityId)).toHaveLength(1);
      expect(
        page.items.find((activity) => activity.id === activityId)?.dates,
      ).toHaveLength(2);
      expect(page.totalPages).toBeGreaterThanOrEqual(1);

      const firstOccurrenceOnly = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          from: '2026-08-14T18:00:00+12:00',
          to: '2026-08-14T19:00:00+12:00',
        })
        .expect(200);
      const narrowPage = firstOccurrenceOnly.body as {
        items: Array<{ id: string; dates: unknown[] }>;
      };
      expect(
        narrowPage.items.find((activity) => activity.id === activityId)?.dates,
      ).toHaveLength(1);

      const exclusiveBoundary = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          from: '2026-08-14T00:00:00+12:00',
          to: '2026-08-14T18:00:00+12:00',
        })
        .expect(200);
      expect(
        (exclusiveBoundary.body as { items: Array<{ id: string }> }).items,
      ).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: activityId })]),
      );
    });

    it('searches public activities and supports descending date order', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, q: 'e2e activity', sort: 'desc' })
        .expect(200);
      const page = response.body as {
        items: Array<{ id: string; dates: Array<{ startsAt: string }> }>;
      };

      expect(page.items.map(({ id }) => id)).toEqual([
        laterActivityId,
        activityId,
      ]);
      expect(page.items[0].dates[0].startsAt).toBe('2026-08-14T22:00:00.000Z');
    });

    it('sorts by distance before pagination and places missing coordinates last', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          ...publicRange,
          sortBy: 'distance',
          latitude: -37.791,
          longitude: 175.284,
        })
        .expect(200);
      const page = response.body as {
        items: Array<{ id: string; distanceKm?: number }>;
      };
      const first = page.items.findIndex(({ id }) => id === activityId);
      const withoutCoordinates = page.items.findIndex(
        ({ id }) => id === laterActivityId,
      );
      expect(first).toBeGreaterThanOrEqual(0);
      expect(withoutCoordinates).toBeGreaterThan(first);
      expect(page.items[first].distanceKm).toBeGreaterThanOrEqual(0);
      expect(page.items[withoutCoordinates].distanceKm).toBeUndefined();
    });

    it('requires coordinates for distance sorting', () => {
      return request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, sortBy: 'distance' })
        .expect(400);
    });

    it('returns filter options used by public activities', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/activities/filters')
        .query(publicRange)
        .expect(200);
      const options = response.body as {
        categories: Array<{ category: string; count: number }>;
        suburbs: string[];
        cancelledCount: number;
      };

      expect(options.categories.map(({ category }) => category)).toEqual(
        Object.values(ActivityCategory),
      );
      expect(
        options.categories.find(({ category }) => category === 'community')
          ?.count,
      ).toBeGreaterThanOrEqual(1);
      expect(options.suburbs).toContain('Hamilton East');
      expect(options.cancelledCount).toEqual(expect.any(Number));
    });

    it('supports cost, search and case-insensitive suburb filters', async () => {
      const freeResponse = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          ...publicRange,
          costType: 'free',
          q: activityTitle,
          suburb: 'hamilton east',
        })
        .expect(200);
      const freeItems = (freeResponse.body as { items: Array<{ id: string }> })
        .items;
      expect(freeItems).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: activityId })]),
      );
      expect(freeItems).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: laterActivityId }),
        ]),
      );

      const paidResponse = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, costType: 'paid' })
        .expect(200);
      expect(
        (paidResponse.body as { items: Array<{ id: string }> }).items,
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: laterActivityId }),
        ]),
      );
    });

    it('returns explainable recommendations for a confirmed intent', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/discovery/recommendations')
        .send({
          intent: {
            date: '2026-08-14',
            availableFrom: '17:00',
            availableTo: '22:00',
            timezone: 'Pacific/Auckland',
            required: { environment: 'indoor', freeOnly: true },
            preferred: { free: true, interests: [], suburb: 'Hamilton East' },
            targetActivityCount: 2,
            travelMode: 'driving',
          },
        })
        .expect(200);
      const body = response.body as {
        items: Array<{
          activity: { id: string };
          score: number;
          reasons: Array<{ code: string }>;
        }>;
      };

      const recommended = body.items.find(
        (item) => item.activity.id === activityId,
      );
      expect(recommended?.score).toBe(100);
      expect(recommended?.reasons.map(({ code }) => code)).toEqual(
        expect.arrayContaining(['FREE', 'PREFERRED_SUBURB']),
      );
    });

    it('keeps useful local search conditions when Gemini is not configured', async () => {
      const config = app.get(ConfigService);
      const originalKey = config.get<string>('GEMINI_API_KEY');
      config.set('GEMINI_API_KEY', '');
      try {
        const response = await request(app.getHttpServer())
          .post('/api/v1/discovery/parse')
          .send({
            text: 'Free family activities on Saturday afternoon',
            referenceTime: '2026-08-10T10:00:00+12:00',
            timezone: 'Pacific/Auckland',
          })
          .expect(200);

        const body = response.body as {
          intent: Record<string, unknown> | null;
          source: string;
          manualEntryRequired: boolean;
        };
        expect(body.intent).toEqual(
          expect.objectContaining({
            date: '2026-08-15',
            availableFrom: '12:00',
            availableTo: '17:00',
            required: {
              familyFriendly: true,
              freeOnly: true,
            },
            preferred: { interests: [] },
          }),
        );
        expect(body.source).toBe('manual');
        expect(body.manualEntryRequired).toBe(false);
      } finally {
        config.set('GEMINI_API_KEY', originalKey);
      }
    });

    it('rejects an invalid public date range', () => {
      return request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          from: '2026-08-17T00:00:00+12:00',
          to: '2026-08-10T00:00:00+12:00',
        })
        .expect(400);
    });

    it('requires a public date range and limits it to one week', async () => {
      await request(app.getHttpServer()).get('/api/v1/activities').expect(400);

      await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({
          from: '2026-08-01T00:00:00+12:00',
          to: '2026-08-10T00:00:00+12:00',
        })
        .expect(400);
    });

    it('moves a cancelled activity into its separate public view', async () => {
      const cancelResponse = await adminAgent
        .post(`/api/v1/admin/activities/${activityId}/cancel`)
        .expect(200);
      const cancelled = cancelResponse.body as {
        status: string;
        cancelledAt: string | null;
      };
      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).not.toBeNull();

      const publicResponse = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, q: activityTitle })
        .expect(200);
      expect(
        (
          publicResponse.body as {
            items: Array<{ id: string; status: string }>;
          }
        ).items,
      ).not.toEqual(
        expect.arrayContaining([expect.objectContaining({ id: activityId })]),
      );

      const cancelledResponse = await request(app.getHttpServer())
        .get('/api/v1/activities')
        .query({ ...publicRange, includeCancelled: true, q: activityTitle })
        .expect(200);
      expect(
        (
          cancelledResponse.body as {
            items: Array<{ id: string; status: string }>;
          }
        ).items,
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: activityId, status: 'cancelled' }),
        ]),
      );

      await adminAgent
        .delete(`/api/v1/admin/activities/${activityId}`)
        .expect(409);
    });

    it('deletes a separate draft activity', async () => {
      const createResponse = await adminAgent
        .post('/api/v1/admin/activities')
        .send({
          title: `Deletable Draft ${uniquePart}`,
          description: 'This draft will be deleted',
          dates: [{ startsAt: '2026-08-16T18:00:00+12:00' }],
        })
        .expect(201);
      const draft = createResponse.body as { id: string };
      activityIds.push(draft.id);

      await adminAgent
        .delete(`/api/v1/admin/activities/${draft.id}`)
        .expect(204);

      await adminAgent.get(`/api/v1/admin/activities/${draft.id}`).expect(404);
    });
  });

  afterAll(async () => {
    if (app) {
      if (activityIds.length) {
        await dataSource.getRepository(Activity).delete({
          id: In(activityIds),
        });
      }
      if (venueIds.length) {
        await dataSource.getRepository(Venue).delete({ id: In(venueIds) });
      }
      if (tagIds.length) {
        await dataSource.getRepository(Tag).delete({ id: In(tagIds) });
      }
      if (sourceIds.length) {
        await dataSource.getRepository(Source).delete({ id: In(sourceIds) });
      }
      await dataSource
        .getRepository(Venue)
        .delete({ name: 'Imported E2E Venue' });
      await dataSource.getRepository(Tag).delete({ slug: 'imported' });
      if (adminUserId) {
        await dataSource.getRepository(AdminSession).delete({ adminUserId });
        await dataSource.getRepository(AdminUser).delete(adminUserId);
      }
      await app.close();
      await new Promise<void>((resolve, reject) => {
        feedServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
