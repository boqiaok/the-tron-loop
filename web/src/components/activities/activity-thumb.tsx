"use client";

import {
  Hammer,
  MessagesSquare,
  Music,
  Smile,
  Store,
  Trees,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { getCategory } from "@/lib/activities/category";
import { cn } from "@/lib/utils";
import type { Activity, ActivityCategory } from "@/types/activity";

const CANCELLED_TINT = "#8A8E95";

/** What a listing without a photo shows, so it reads as a kind of activity. */
const CATEGORY_ICONS: Record<ActivityCategory, LucideIcon> = {
  market: Store,
  workshop: Hammer,
  family: Smile,
  outdoors: Trees,
  arts_music: Music,
  community: MessagesSquare,
};

/**
 * 58px (desktop) / 50px (mobile) wide, stretched to the row's height so it
 * fills the row rather than floating in it; the min height keeps short rows
 * from collapsing it. Without a photo it shows the category's icon on a tint
 * of the category colour, so rows never change height.
 */
export function ActivityThumb({
  activity,
  className,
}: {
  activity: Pick<Activity, "imageUrl" | "category" | "status">;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before hydration attaches onError.
  useEffect(() => {
    const element = image.current;
    if (element?.complete && element.naturalWidth === 0) setFailed(true);
  }, []);
  const color =
    activity.status === "cancelled"
      ? CANCELLED_TINT
      : getCategory(activity.category).color;

  const Icon = CATEGORY_ICONS[activity.category] ?? MessagesSquare;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid min-h-[50px] w-[50px] shrink-0 place-items-center self-stretch overflow-hidden rounded-[7px] border border-line md:min-h-14 md:w-[58px] md:rounded-[8px]",
        activity.status === "cancelled" && "grayscale",
        className,
      )}
      style={{ backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
    >
      {activity.imageUrl && !failed ? (
        // Listing photos come from many organiser hosts, so next/image's
        // allow-list does not fit; the thumbnail is small and lazy-loaded.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={image}
          src={activity.imageUrl}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Icon className="size-5 opacity-70 md:size-[22px]" style={{ color }} />
      )}
    </span>
  );
}
