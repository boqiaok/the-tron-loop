import { TZDateMini } from '@date-fns/tz';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { Brackets, Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service';
import { createSlug, findAvailableSlug } from '../activities/activity-slug';
import { Activity } from '../activities/entities/activity.entity';
import { Tag } from '../activities/entities/tag.entity';
import { Venue } from '../activities/entities/venue.entity';
import { ActivityCostType } from '../activities/enums/activity-cost-type.enum';
import { ActivityStatus } from '../activities/enums/activity-status.enum';
import { ActivityCategory } from '../activities/enums/activity-category.enum';
import { ActivityEnvironment } from '../activities/enums/activity-environment.enum';
import { inferActivityScheduling } from '../activities/activity-duration';
import {
  CreateSourceDto,
  ImportRunResponseDto,
  SourceResponseDto,
  UpdateSourceDto,
} from './dto/source.dto';
import { ImportItem, ImportItemOutcome } from './entities/import-item.entity';
import { ImportRun, ImportRunStatus } from './entities/import-run.entity';
import { Source } from './entities/source.entity';
import { isSameTitle, isSameVenue, normalizeTitle } from './activity-match';
import { EventfindaAdapter } from './eventfinda.adapter';
import { HamiltonGardensAdapter } from './hamilton-gardens.adapter';
import { HamiltonLibrariesAdapter } from './hamilton-libraries.adapter';
import { HliveAdapter } from './hlive.adapter';
import { JsonFeedAdapter } from './json-feed.adapter';
import { WaikatoMuseumAdapter } from './waikato-museum.adapter';
import { getImportWindow, ImportWindow } from './import-window';
import { isKnownLabel } from './infer-category';
import { ImportedActivity, SourceAdapter } from './source-adapter';
import {
  diffSnapshots,
  findAddedDates,
  findRemovedDates,
  isSameCost,
  SourceSnapshot,
  toSourceSnapshot,
  toUnlistedSnapshot,
  withAddedDates,
  withoutUnlisted,
} from './source-snapshot';
import { SourceType } from './source-type.enum';

export interface CategoryReclassification {
  changes: Array<{
    activityId: string;
    title: string;
    status: ActivityStatus;
    from: ActivityCategory;
    to: ActivityCategory;
  }>;
  unchanged: number;
  failed: Array<{ activityId: string; title: string; error: string }>;
  /** Source category names missing from the mapping, most common first. */
  unknownLabels: Array<{ label: string; count: number }>;
}

@Injectable()
export class IngestionService {
  private readonly adapters: Record<SourceType, SourceAdapter>;

  constructor(
    @InjectRepository(Source)
    private readonly sources: Repository<Source>,
    @InjectRepository(ImportRun)
    private readonly runs: Repository<ImportRun>,
    @InjectRepository(ImportItem)
    private readonly items: Repository<ImportItem>,
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    @InjectRepository(Venue)
    private readonly venues: Repository<Venue>,
    @InjectRepository(Tag)
    private readonly tags: Repository<Tag>,
    private readonly activitiesService: ActivitiesService,
    jsonFeedAdapter: JsonFeedAdapter,
    eventfindaAdapter: EventfindaAdapter,
    hamiltonLibrariesAdapter: HamiltonLibrariesAdapter,
    waikatoMuseumAdapter: WaikatoMuseumAdapter,
    hliveAdapter: HliveAdapter,
    hamiltonGardensAdapter: HamiltonGardensAdapter,
  ) {
    this.adapters = {
      [SourceType.JsonFeed]: jsonFeedAdapter,
      [SourceType.Eventfinda]: eventfindaAdapter,
      [SourceType.HamiltonLibraries]: hamiltonLibrariesAdapter,
      [SourceType.WaikatoMuseum]: waikatoMuseumAdapter,
      [SourceType.Hlive]: hliveAdapter,
      [SourceType.HamiltonGardens]: hamiltonGardensAdapter,
    };
  }

  async createSource(dto: CreateSourceDto): Promise<SourceResponseDto> {
    if (await this.sources.existsBy({ name: dto.name.trim() })) {
      throw new ConflictException('A source with this name already exists');
    }
    const source = await this.sources.save(
      this.sources.create({
        name: dto.name.trim(),
        sourceType: dto.sourceType,
        feedUrl: dto.feedUrl,
        enabled: dto.enabled ?? true,
        scheduleHours: dto.scheduleHours ?? 6,
        lastRunAt: null,
      }),
    );
    return mapSource(source);
  }

  async updateSource(
    id: string,
    dto: UpdateSourceDto,
  ): Promise<SourceResponseDto> {
    const source = await this.getSource(id);
    if (dto.name !== undefined) source.name = dto.name.trim();
    if (dto.sourceType !== undefined) source.sourceType = dto.sourceType;
    if (dto.feedUrl !== undefined) source.feedUrl = dto.feedUrl;
    if (dto.enabled !== undefined) source.enabled = dto.enabled;
    if (dto.scheduleHours !== undefined)
      source.scheduleHours = dto.scheduleHours;
    try {
      return mapSource(await this.sources.save(source));
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('A source with this name already exists');
      }
      throw error;
    }
  }

  async listSources(): Promise<SourceResponseDto[]> {
    return (await this.sources.find({ order: { name: 'ASC' } })).map(mapSource);
  }

  async listRuns(): Promise<ImportRunResponseDto[]> {
    return (
      await this.runs.find({
        relations: { source: true },
        order: { startedAt: 'DESC' },
        take: 50,
      })
    ).map(mapRun);
  }

  async importSource(sourceId: string): Promise<ImportRunResponseDto> {
    const source = await this.getSource(sourceId);
    if (
      await this.runs.existsBy({
        sourceId,
        status: ImportRunStatus.Running,
      })
    ) {
      throw new ConflictException('This source already has an import running');
    }

    let run = await this.runs.save(
      this.runs.create({
        sourceId,
        status: ImportRunStatus.Running,
        startedAt: new Date(),
        finishedAt: null,
        error: null,
      }),
    );

    try {
      const adapter = this.adapters[source.sourceType];
      const feed = await adapter.fetch(source);
      const now = new Date();
      const window = getImportWindow(now.getTime());
      const seenExternalIds = new Set<string>();
      for (const raw of feed) {
        seenExternalIds.add(readExternalId(raw));
        try {
          const item = adapter.parse(raw);
          const snapshot = toSourceSnapshot(item, window);
          const outcome = await this.importItem(
            source,
            run,
            item,
            snapshot,
            now,
          );
          incrementOutcome(run, outcome);
        } catch (error) {
          run.failedCount += 1;
          await this.items.save(
            this.items.create({
              runId: run.id,
              sourceId,
              externalId: readExternalId(raw),
              fingerprint: fingerprint(JSON.stringify(raw)),
              activityId: null,
              outcome: ImportItemOutcome.Failed,
              message: errorMessage(error),
              rawPayload: raw,
            }),
          );
        }
      }
      // An empty feed more likely means the site broke than that every
      // listing ended, so nothing is flagged as unlisted.
      if (feed.length) {
        await this.flagUnlistedActivities(source, seenExternalIds, window, now);
      }
      run.status = ImportRunStatus.Succeeded;
    } catch (error) {
      run.status = ImportRunStatus.Failed;
      run.error = errorMessage(error);
    }

    run.finishedAt = new Date();
    source.lastRunAt = run.finishedAt;
    await this.sources.save(source);
    run = await this.runs.save(run);
    run.source = source;
    return mapRun(run);
  }

  /**
   * Recomputes the category of every imported draft and published activity
   * from its latest source payload, saving the changes only when asked.
   * Activities created by administrators are never touched.
   */
  async reclassifyCategories(
    apply: boolean,
  ): Promise<CategoryReclassification> {
    const rows = await this.items
      .createQueryBuilder('item')
      .innerJoin('item.activity', 'activity')
      .innerJoin('item.source', 'source')
      .select('activity.id', 'activityId')
      .addSelect('activity.title', 'title')
      .addSelect('activity.status', 'status')
      .addSelect('activity.category', 'category')
      .addSelect('item.rawPayload', 'rawPayload')
      .addSelect('source.sourceType', 'sourceType')
      .distinctOn(['item.activity_id'])
      .where('activity.status IN (:...statuses)', {
        statuses: [ActivityStatus.Draft, ActivityStatus.Published],
      })
      .andWhere('item.outcome <> :failed', {
        failed: ImportItemOutcome.Failed,
      })
      .orderBy('item.activity_id', 'ASC')
      .addOrderBy('item.created_at', 'DESC')
      .getRawMany<{
        activityId: string;
        title: string;
        status: ActivityStatus;
        category: ActivityCategory;
        rawPayload: Record<string, unknown>;
        sourceType: SourceType;
      }>();

    const result: CategoryReclassification = {
      changes: [],
      unchanged: 0,
      failed: [],
      unknownLabels: [],
    };
    const unknownLabels = new Map<string, number>();
    for (const row of rows) {
      try {
        const { category, labels } = this.adapters[row.sourceType].categorize(
          row.rawPayload,
        );
        for (const label of labels.filter((label) => !isKnownLabel(label))) {
          unknownLabels.set(
            label.trim(),
            (unknownLabels.get(label.trim()) ?? 0) + 1,
          );
        }
        if (category === row.category) {
          result.unchanged += 1;
        } else {
          result.changes.push({
            activityId: row.activityId,
            title: row.title,
            status: row.status,
            from: row.category,
            to: category,
          });
        }
      } catch (error) {
        result.failed.push({
          activityId: row.activityId,
          title: row.title,
          error: errorMessage(error),
        });
      }
    }
    result.unknownLabels = [...unknownLabels]
      .map(([label, count]) => ({ label, count }))
      .sort((left, right) => right.count - left.count);

    if (apply) {
      for (const change of result.changes) {
        await this.activities.update(change.activityId, {
          category: change.to,
        });
      }
    }
    return result;
  }

  async importDueSources(): Promise<void> {
    const now = Date.now();
    const sources = await this.sources.findBy({ enabled: true });
    for (const source of sources) {
      const dueAt =
        (source.lastRunAt?.getTime() ?? 0) + source.scheduleHours * 3_600_000;
      if (dueAt <= now) await this.importSource(source.id);
    }
  }

  private async importItem(
    source: Source,
    run: ImportRun,
    item: ImportedActivity,
    snapshot: SourceSnapshot,
    now: Date,
  ): Promise<ImportItemOutcome> {
    const firstDate = item.dates[0];
    const itemFingerprint = fingerprint(
      `${normalize(item.title)}|${firstDate?.startsAt ?? 'cancelled'}|${normalize(item.venue?.name ?? '')}`,
    );
    const existing = await this.activities.findOneBy({
      sourceId: source.id,
      externalId: item.externalId,
    });

    let activityId: string | null = existing?.id ?? null;
    let outcome: ImportItemOutcome;
    let message: string | null = null;

    if (existing?.status === ActivityStatus.Rejected) {
      outcome = ImportItemOutcome.Ignored;
      message = 'Rejected by an editor';
    } else if (existing?.status === ActivityStatus.Cancelled) {
      outcome = ImportItemOutcome.Ignored;
      message = 'Cancelled by an editor';
    } else if (existing?.status === ActivityStatus.Published) {
      ({ outcome, message } = await this.compareWithPublished(
        existing,
        item,
        snapshot,
        now,
      ));
    } else if (item.isCancelled) {
      outcome = ImportItemOutcome.ReviewRequired;
      message = 'The source marks this activity as cancelled';
    } else if (!firstDate) {
      // Paused at its source, such as over a holiday: nothing to import yet.
      outcome = ImportItemOutcome.Ignored;
      message = 'No dates in the import window';
    } else {
      const duplicate = await this.findDuplicate(
        source,
        item,
        itemFingerprint,
        existing?.id ?? null,
      );
      if (!existing && duplicate) {
        outcome = ImportItemOutcome.Duplicate;
        activityId = duplicate.id;
        const filledCost = await this.fillMissingCost(duplicate, item);
        message = `Matches existing activity "${duplicate.title}" (same title, start time and venue)${filledCost ? ' and filled its missing cost' : ''}`;
      } else {
        const venueId = await this.resolveVenue(item.venue);
        const tagIds = await this.resolveTags(item.tags);
        const inferredScheduling = inferActivityScheduling(item);
        // A listing without a price never clears a known one, such as a price
        // filled in from another source's matching listing.
        const keepCost =
          existing !== null &&
          item.costType === ActivityCostType.Unknown &&
          existing.costType !== ActivityCostType.Unknown;
        const input = {
          title: item.title,
          summary: item.summary,
          description: item.description,
          imageUrl: item.imageUrl,
          category: item.category ?? ActivityCategory.Community,
          environment: item.environment ?? ActivityEnvironment.Unknown,
          scheduleMode: item.scheduleMode ?? inferredScheduling.scheduleMode,
          visitMinutes:
            item.visitMinutes === undefined
              ? inferredScheduling.visitMinutes
              : item.visitMinutes,
          durationSource:
            item.durationSource ?? inferredScheduling.durationSource,
          sourceUrl: item.sourceUrl ?? source.feedUrl,
          ...(keepCost
            ? {
                costType: existing.costType,
                costAmountFrom:
                  existing.costAmountFrom === null
                    ? null
                    : Number(existing.costAmountFrom),
                costDetails: existing.costDetails,
              }
            : {
                costType: item.costType,
                costAmountFrom: item.costAmountFrom,
                costDetails: item.costDetails,
              }),
          currency: 'NZD',
          venueId,
          tagIds,
          dates: item.dates.map((date) => ({
            ...date,
            recurrenceRule: null,
          })),
        };

        if (existing) {
          await this.activitiesService.update(existing.id, input);
          activityId = existing.id;
          if (duplicate) {
            outcome = ImportItemOutcome.ReviewRequired;
            message =
              'This existing imported activity matches another activity';
          } else {
            outcome = ImportItemOutcome.Updated;
          }
        } else {
          const created = await this.activitiesService.create({
            ...input,
            slug: await findAvailableSlug(item.title, (slug) =>
              this.activities.exists({ where: { slug } }),
            ),
          });
          activityId = created.id;
          outcome = ImportItemOutcome.Created;
        }
        // Drafts follow their source, so the latest listing is accepted.
        await this.activities.update(activityId, {
          sourceId: source.id,
          externalId: item.externalId,
          importFingerprint: itemFingerprint,
          sourceSnapshot: snapshot,
          pendingSourceSnapshot: null,
        });
      }
    }

    await this.items.save(
      this.items.create({
        runId: run.id,
        sourceId: source.id,
        externalId: item.externalId,
        fingerprint: itemFingerprint,
        activityId,
        outcome,
        message,
        rawPayload: item.raw,
      }),
    );
    return outcome;
  }

  private async resolveVenue(
    venue: ImportedActivity['venue'],
  ): Promise<string | null> {
    if (!venue) return null;
    let existing = await this.venues
      .createQueryBuilder('venue')
      .where('LOWER(venue.name) = LOWER(:name)', { name: venue.name })
      .andWhere("COALESCE(LOWER(venue.address), '') = LOWER(:address)", {
        address: venue.address ?? '',
      })
      .getOne();
    if (!existing) {
      existing = await this.venues.save(
        this.venues.create({
          name: venue.name,
          address: venue.address,
          suburb: venue.suburb,
          city: 'Hamilton',
          latitude: venue.latitude ?? null,
          longitude: venue.longitude ?? null,
        }),
      );
    } else if (
      (existing.latitude === null && venue.latitude != null) ||
      (existing.longitude === null && venue.longitude != null)
    ) {
      existing.latitude ??= venue.latitude ?? null;
      existing.longitude ??= venue.longitude ?? null;
      existing = await this.venues.save(existing);
    }
    return existing.id;
  }

  private async resolveTags(names: string[]): Promise<string[]> {
    const ids: string[] = [];
    for (const name of names) {
      const slug = createSlug(name);
      if (!slug) continue;
      let tag = await this.tags.findOneBy({ slug });
      if (!tag) tag = await this.tags.save(this.tags.create({ name, slug }));
      ids.push(tag.id);
    }
    return ids;
  }

  private async getSource(id: string): Promise<Source> {
    const source = await this.sources.findOneBy({ id });
    if (!source) throw new NotFoundException('Source not found');
    return source;
  }

  /**
   * Published activities from this source that it no longer lists while
   * they still have upcoming dates inside the import window. The change is
   * left for an editor; once accepted, it is not raised again.
   */
  private async flagUnlistedActivities(
    source: Source,
    seenExternalIds: Set<string>,
    window: ImportWindow,
    now: Date,
  ): Promise<void> {
    const activities = await this.activities.find({
      where: { sourceId: source.id, status: ActivityStatus.Published },
      relations: { venue: true, dates: true },
    });
    const windowEnd = new Date(window.endsAt).getTime();
    for (const activity of activities) {
      if (
        !activity.externalId ||
        seenExternalIds.has(activity.externalId) ||
        activity.sourceSnapshot?.unlistedDates
      ) {
        continue;
      }
      const upcoming = activity.dates
        .map(({ startsAt }) => startsAt)
        .filter(
          (startsAt) =>
            startsAt.getTime() >= now.getTime() &&
            startsAt.getTime() <= windowEnd,
        )
        .map((startsAt) => startsAt.toISOString())
        .sort();
      if (!upcoming.length) continue;

      const accepted =
        activity.sourceSnapshot ?? toActivitySnapshot(activity, window);
      await this.activities.update(activity.id, {
        sourceSnapshot: accepted,
        pendingSourceSnapshot: toUnlistedSnapshot(accepted, upcoming),
      });
    }
  }

  /**
   * Gives a draft without a known cost the price a matching listing from
   * another source states. Published activities change only through review.
   */
  private async fillMissingCost(
    activity: Activity,
    item: ImportedActivity,
  ): Promise<boolean> {
    if (
      activity.status !== ActivityStatus.Draft ||
      activity.costType !== ActivityCostType.Unknown ||
      item.costType === ActivityCostType.Unknown
    ) {
      return false;
    }
    await this.activities.update(activity.id, {
      costType: item.costType,
      costAmountFrom:
        item.costAmountFrom === null ? null : item.costAmountFrom.toFixed(2),
      currency: 'NZD',
      costDetails: item.costDetails,
    });
    return true;
  }

  /**
   * A published activity follows its source where that is safe: new and
   * removed dates, and a cost or title the editor has not changed, are
   * applied, and a cancellation at the source cancels it. What remains waits
   * for an editor, compared with the listing the editor last accepted rather
   * than the activity: a changed venue, an edited field the source changed
   * again, or every upcoming date gone.
   */
  private async compareWithPublished(
    activity: Activity,
    item: ImportedActivity,
    snapshot: SourceSnapshot,
    now: Date,
  ): Promise<{ outcome: ImportItemOutcome; message: string | null }> {
    if (!activity.sourceSnapshot) {
      // Published before snapshots were kept: this listing is the baseline.
      await this.activities.update(activity.id, {
        sourceSnapshot: snapshot,
        pendingSourceSnapshot: null,
      });
      return { outcome: ImportItemOutcome.Unchanged, message: null };
    }

    // The source lists the activity again, so it is no longer unlisted.
    let accepted = withoutUnlisted(activity.sourceSnapshot);
    if (snapshot.cancelled && !accepted.cancelled) {
      await this.activitiesService.cancel(activity.id);
      await this.activities.update(activity.id, {
        sourceSnapshot: snapshot,
        pendingSourceSnapshot: null,
      });
      return {
        outcome: ImportItemOutcome.Updated,
        message: 'Cancelled because the source cancelled it',
      };
    }

    const applied: string[] = [];
    const added = findAddedDates(accepted, snapshot, now);
    if (added.length && !snapshot.cancelled) {
      const addedTimes = new Set(added);
      await this.activitiesService.addDates(
        activity.id,
        item.dates.filter(({ startsAt }) =>
          addedTimes.has(new Date(startsAt).toISOString()),
        ),
      );
      accepted = withAddedDates(accepted, snapshot, added);
      applied.push(`added ${countOf(added.length, 'new date')}`);
    }

    const removed = findRemovedDates(accepted, snapshot, now);
    if (removed.length && (await this.keepsUpcomingDates(activity, removed))) {
      await this.activitiesService.removeDates(
        activity.id,
        removed.map((date) => new Date(date)),
      );
      const removedTimes = new Set(removed);
      accepted = {
        ...accepted,
        dates: accepted.dates.filter((date) => !removedTimes.has(date)),
      };
      applied.push(`removed ${countOf(removed.length, 'date')}`);
    }

    // The editor has not changed the cost, so it follows the source. A
    // listing that stops stating a price never clears a known one.
    const activityCost = {
      costType: activity.costType,
      costAmountFrom:
        activity.costAmountFrom === null
          ? null
          : Number(activity.costAmountFrom),
    };
    if (
      !isSameCost(accepted, snapshot) &&
      isSameCost(accepted, activityCost) &&
      snapshot.costType !== ActivityCostType.Unknown
    ) {
      await this.activities.update(activity.id, {
        costType: item.costType,
        costAmountFrom:
          item.costAmountFrom === null ? null : item.costAmountFrom.toFixed(2),
        costDetails: item.costDetails,
      });
      accepted = {
        ...accepted,
        costType: snapshot.costType,
        costAmountFrom: snapshot.costAmountFrom,
      };
      applied.push('updated the cost');
    }

    if (
      normalizeTitle(accepted.title) !== normalizeTitle(snapshot.title) &&
      normalizeTitle(accepted.title) === normalizeTitle(activity.title)
    ) {
      await this.activities.update(activity.id, { title: item.title });
      accepted = { ...accepted, title: snapshot.title };
      applied.push('updated the title');
    }

    const changes = diffSnapshots(accepted, snapshot, now);
    await this.activities.update(activity.id, {
      sourceSnapshot: accepted,
      pendingSourceSnapshot: changes.length ? snapshot : null,
    });
    const appliedMessage = applied.length
      ? capitalize(applied.join(', '))
      : null;
    if (changes.length) {
      const review = `The source changed: ${changes
        .map(({ kind }) => kind.replace('_', ' '))
        .join(', ')}`;
      return {
        outcome: ImportItemOutcome.ReviewRequired,
        message: appliedMessage ? `${appliedMessage}. ${review}` : review,
      };
    }
    return appliedMessage
      ? { outcome: ImportItemOutcome.Updated, message: appliedMessage }
      : { outcome: ImportItemOutcome.Unchanged, message: null };
  }

  /**
   * Whether the activity still has an upcoming date once these are removed.
   * When none would remain, the activity has likely ended at its source, so
   * an editor decides whether to cancel it.
   */
  private async keepsUpcomingDates(
    activity: Activity,
    removed: string[],
  ): Promise<boolean> {
    const removedTimes = new Set(removed.map((date) => Date.parse(date)));
    const { dates } = await this.activities.findOneOrFail({
      where: { id: activity.id },
      relations: { dates: true },
    });
    const now = Date.now();
    return dates.some(
      ({ startsAt }) =>
        startsAt.getTime() >= now && !removedTimes.has(startsAt.getTime()),
    );
  }

  /**
   * Finds an activity already describing this listing: first by the exact
   * import fingerprint, then across other sources by a shared start time (or
   * day, for an all-day date) with the same title and a compatible venue
   * (sources name venues differently).
   */
  private async findDuplicate(
    source: Source,
    item: ImportedActivity,
    itemFingerprint: string,
    existingId: string | null,
  ): Promise<Activity | null> {
    const exact = await this.activities.findOneBy({
      importFingerprint: itemFingerprint,
    });
    if (exact && exact.id !== existingId) return exact;
    if (!item.dates.length) return null;

    // A source that has not announced times lists the day as all day, so an
    // all-day date meets any start on its local day, in either direction.
    const timed = item.dates.filter((date) => !date.isAllDay);
    const allDay = item.dates
      .filter((date) => date.isAllDay)
      .map((date) => localDayBounds(date.startsAt, date.timezone));
    const query = this.activities
      .createQueryBuilder('activity')
      .innerJoin('activity.dates', 'date')
      .leftJoinAndSelect('activity.venue', 'venue')
      .where(
        new Brackets((sameDay) => {
          if (timed.length) {
            sameDay
              .orWhere('date.startsAt IN (:...startsAt)', {
                startsAt: timed.map((date) => new Date(date.startsAt)),
              })
              .orWhere('date.isAllDay = true AND date.startsAt IN (:...days)', {
                days: timed.map(
                  (date) => localDayBounds(date.startsAt, date.timezone).from,
                ),
              });
          }
          allDay.forEach(({ from, to }, index) => {
            sameDay.orWhere(
              `date.startsAt >= :dayFrom${index} AND date.startsAt < :dayTo${index}`,
              { [`dayFrom${index}`]: from, [`dayTo${index}`]: to },
            );
          });
        }),
      )
      .andWhere('activity.sourceId IS DISTINCT FROM :sourceId', {
        sourceId: source.id,
      });
    if (existingId) {
      query.andWhere('activity.id <> :existingId', { existingId });
    }
    const candidates = await query.take(50).getMany();
    return (
      candidates.find(
        (candidate) =>
          isSameTitle(candidate.title, item.title) &&
          isSameVenue(candidate.venue, item.venue),
      ) ?? null
    );
  }
}

/** A baseline for an activity published before snapshots were kept. */
function toActivitySnapshot(
  activity: Activity,
  window: ImportWindow,
): SourceSnapshot {
  return {
    title: activity.title,
    venue: activity.venue
      ? { name: activity.venue.name, address: activity.venue.address }
      : null,
    costType: activity.costType,
    costAmountFrom:
      activity.costAmountFrom === null ? null : Number(activity.costAmountFrom),
    cancelled: false,
    dates: activity.dates.map(({ startsAt }) => startsAt.toISOString()),
    windowEnd: new Date(window.endsAt).toISOString(),
  };
}

/** Local midnight to the next midnight for the day a start falls on. */
function localDayBounds(
  startsAt: string,
  timezone: string,
): { from: Date; to: Date } {
  const start = new TZDateMini(startsAt, timezone);
  const midnight = (offsetDays: number) =>
    new Date(
      new TZDateMini(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + offsetDays,
        timezone,
      ).getTime(),
    );
  return { from: midnight(0), to: midnight(1) };
}

function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function fingerprint(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function readExternalId(raw: Record<string, unknown>): string {
  const value = raw.externalId ?? raw.id;
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).slice(0, 255);
  }
  return 'unknown';
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function incrementOutcome(run: ImportRun, outcome: ImportItemOutcome): void {
  if (outcome === ImportItemOutcome.Created) run.createdCount += 1;
  if (outcome === ImportItemOutcome.Updated) run.updatedCount += 1;
  if (outcome === ImportItemOutcome.Duplicate) run.duplicateCount += 1;
  if (outcome === ImportItemOutcome.ReviewRequired) run.reviewCount += 1;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message.slice(0, 2_000)
    : 'Unknown import error';
}

function mapSource(source: Source): SourceResponseDto {
  return {
    id: source.id,
    name: source.name,
    sourceType: source.sourceType,
    feedUrl: source.feedUrl,
    enabled: source.enabled,
    scheduleHours: source.scheduleHours,
    lastRunAt: source.lastRunAt?.toISOString() ?? null,
  };
}

function mapRun(run: ImportRun): ImportRunResponseDto {
  return {
    id: run.id,
    sourceId: run.sourceId,
    sourceName: run.source.name,
    status: run.status,
    createdCount: run.createdCount,
    updatedCount: run.updatedCount,
    duplicateCount: run.duplicateCount,
    reviewCount: run.reviewCount,
    failedCount: run.failedCount,
    error: run.error,
    startedAt: run.startedAt.toISOString(),
    finishedAt: run.finishedAt?.toISOString() ?? null,
  };
}
