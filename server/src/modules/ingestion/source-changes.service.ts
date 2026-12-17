import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service';
import { toAdminActivityResponse } from '../activities/activity.mapper';
import { Activity } from '../activities/entities/activity.entity';
import { ActivityStatus } from '../activities/enums/activity-status.enum';
import { ChangedActivityResponseDto } from './dto/source-change.dto';
import { diffSnapshots, SourceChangeKind } from './source-snapshot';

@Injectable()
export class SourceChangesService {
  constructor(
    @InjectRepository(Activity)
    private readonly activities: Repository<Activity>,
    private readonly activitiesService: ActivitiesService,
  ) {}

  /** Published activities whose source changed since an editor accepted it. */
  async findPending(): Promise<ChangedActivityResponseDto[]> {
    const now = new Date();
    const activities = await this.activities.find({
      where: {
        status: ActivityStatus.Published,
        pendingSourceSnapshot: Not(IsNull()),
      },
      relations: {
        venue: true,
        dates: true,
        activityTags: { tag: true },
        source: true,
      },
      order: { updatedAt: 'DESC' },
    });

    return activities
      .map((activity) => ({
        activity: toAdminActivityResponse(activity),
        // Compared again now, so dates that have since passed drop out.
        changes: diffSnapshots(
          activity.sourceSnapshot!,
          activity.pendingSourceSnapshot!,
          now,
        ),
      }))
      .filter(({ changes }) => changes.length);
  }

  /**
   * The editor has dealt with the changes: the source's listing is accepted.
   * Upcoming dates the source no longer lists are removed, so a paused
   * activity stays published without dates and returns when they come back.
   */
  async accept(activityId: string): Promise<void> {
    const activity = await this.activities.findOneBy({ id: activityId });
    if (!activity) {
      throw new NotFoundException(`Activity "${activityId}" was not found`);
    }
    const pending = activity.pendingSourceSnapshot;
    if (!pending) {
      throw new ConflictException('This activity has no source changes');
    }

    const removed = new Set(
      diffSnapshots(activity.sourceSnapshot!, pending, new Date())
        .filter(
          ({ kind }) =>
            kind === SourceChangeKind.DatesRemoved ||
            kind === SourceChangeKind.Unlisted,
        )
        .flatMap(({ dates }) => dates.map((date) => Date.parse(date))),
    );
    await this.activitiesService.removeDates(
      activityId,
      [...removed].map((time) => new Date(time)),
    );
    await this.activities.update(activityId, {
      sourceSnapshot: {
        ...pending,
        dates: pending.dates.filter((date) => !removed.has(Date.parse(date))),
      },
      pendingSourceSnapshot: null,
    });
  }
}
