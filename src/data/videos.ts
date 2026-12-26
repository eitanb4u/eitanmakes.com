/**
 * Your videos. You manage them in the EitanMakes app (Site tab), not here:
 * scripts/videos.mjs writes videos.json before every build, and scripts/videos.ts keeps open pages fresh.
 */
import data from './videos.json';
import type { Video } from './videos-shared';

export * from './videos-shared';

export const videos = data as { version: string; posts: Video[]; desk: string[] };

export const DESK_SPOTS = 4;
export const FEED_LENGTH = 6;
const byId = new Map(videos.posts.map((v) => [v.id, v]));
export const deskVideos = videos.desk.map((id) => byId.get(id)).filter((v): v is Video => !!v).slice(0, DESK_SPOTS);
export const feedVideos = videos.posts.slice(0, FEED_LENGTH);
